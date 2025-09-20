import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'npm:@supabase/supabase-js';
import * as kv from './kv_store.tsx';

const app = new Hono();

// Middleware
app.use('*', logger(console.log));
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

// Initialize Supabase
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// Initialize storage bucket
const initializeStorage = async () => {
  const bucketName = 'make-2f76dc5a-legal-documents';
  const { data: buckets } = await supabase.storage.listBuckets();
  const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
  
  if (!bucketExists) {
    const { error } = await supabase.storage.createBucket(bucketName, {
      public: false,
      allowedMimeTypes: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'],
      fileSizeLimit: 10 * 1024 * 1024 // 10MB
    });
    
    if (error) {
      console.log('Error creating bucket:', error);
    } else {
      console.log('Storage bucket created successfully');
    }
  }
};

// Initialize storage on startup
initializeStorage();

// Types
interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

interface Document {
  id: string;
  userId: string;
  name: string;
  type: string;
  content: string;
  language: string;
  uploadDate: string;
  status: 'analyzing' | 'completed' | 'error';
  analysis?: DocumentAnalysis;
  fileUrl?: string;
}

interface DocumentAnalysis {
  summary: string;
  keyPoints: string[];
  legalRisks: string[];
  recommendations: string[];
  complexity: 'low' | 'medium' | 'high';
  translation?: string;
}

// Mock AI analysis function (would integrate with real Gemini AI in production)
const analyzeDocumentWithAI = async (content: string, docType: string, language: string): Promise<DocumentAnalysis> => {
  // Simulate AI processing time
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Mock analysis based on document type and content
  const analysisTemplates = {
    contract: {
      summary: `This contract document establishes comprehensive terms and conditions between parties, defining mutual obligations, payment terms, and performance standards. The document includes standard commercial clauses with specific provisions for ${docType} requirements.`,
      keyPoints: [
        'Clear definition of party obligations and responsibilities',
        'Detailed payment terms and schedules',
        'Performance metrics and delivery timelines',
        'Termination and renewal provisions',
        'Intellectual property rights assignment'
      ],
      legalRisks: [
        'Potential ambiguity in liability limitation clauses',
        'Insufficient force majeure provisions',
        'Unclear dispute resolution procedures',
        'Missing compliance requirements for specific jurisdiction'
      ],
      recommendations: [
        'Clarify liability limitations with specific dollar amounts',
        'Add comprehensive force majeure clause covering pandemic scenarios',
        'Include mandatory arbitration clause for faster dispute resolution',
        'Review local compliance requirements and add specific provisions'
      ]
    },
    agreement: {
      summary: `This agreement document outlines the fundamental understanding between parties regarding their collaborative relationship, establishing clear expectations and operational frameworks.`,
      keyPoints: [
        'Mutual understanding of roles and responsibilities',
        'Collaborative framework establishment',
        'Resource allocation and sharing protocols',
        'Communication and reporting procedures',
        'Confidentiality and non-disclosure provisions'
      ],
      legalRisks: [
        'Vague termination conditions',
        'Insufficient confidentiality protections',
        'Unclear intellectual property ownership'
      ],
      recommendations: [
        'Define specific termination triggers and procedures',
        'Strengthen confidentiality clauses with liquidated damages',
        'Clearly delineate intellectual property ownership and licensing'
      ]
    }
  };

  const template = analysisTemplates[docType as keyof typeof analysisTemplates] || analysisTemplates.contract;
  
  return {
    ...template,
    complexity: Math.random() > 0.6 ? 'high' : Math.random() > 0.3 ? 'medium' : 'low',
    translation: language !== 'en' ? `[Translated to ${language}] ${template.summary}` : undefined
  };
};

// Auth middleware
const requireAuth = async (c: any, next: any) => {
  const accessToken = c.req.header('Authorization')?.split(' ')[1];
  if (!accessToken) {
    return c.json({ error: 'Unauthorized - No token provided' }, 401);
  }

  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  if (error || !user?.id) {
    return c.json({ error: 'Unauthorized - Invalid token' }, 401);
  }

  c.set('userId', user.id);
  c.set('user', user);
  await next();
};

// Routes

// Health check
app.get('/make-server-2f76dc5a/health', (c) => {
  return c.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// User registration
app.post('/make-server-2f76dc5a/auth/register', async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    if (!email || !password || !name) {
      return c.json({ error: 'Email, password, and name are required' }, 400);
    }

    console.log('Attempting to register user:', email);

    // Create user with Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured
      email_confirm: true
    });

    if (error) {
      console.log('Supabase registration error:', error);
      
      // Handle specific error cases
      if (error.message?.includes('User already registered')) {
        return c.json({ error: 'An account with this email already exists. Please sign in instead.' }, 409);
      }
      
      return c.json({ error: error.message || 'Registration failed' }, 400);
    }

    if (!data.user) {
      console.log('No user data returned from Supabase');
      return c.json({ error: 'Failed to create user' }, 500);
    }

    console.log('User created in Supabase:', data.user.id);

    // Store additional user info in KV store
    const userInfo = {
      id: data.user.id,
      name,
      email,
      createdAt: new Date().toISOString()
    };

    await kv.set(`user:${data.user.id}`, userInfo);
    console.log('User info stored in KV store');

    return c.json({ 
      user: userInfo,
      message: 'User registered successfully' 
    });

  } catch (error) {
    console.log('Registration error:', error);
    return c.json({ error: 'Internal server error during registration' }, 500);
  }
});

// Test endpoint for debugging authentication
app.post('/make-server-2f76dc5a/auth/test-signin', async (c) => {
  try {
    const { email, password } = await c.req.json();

    if (!email || !password) {
      return c.json({ error: 'Email and password are required' }, 400);
    }

    console.log('Testing sign in for:', email);

    // Try to sign in with Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.log('Sign in error:', error);
      return c.json({ error: error.message }, 400);
    }

    console.log('Sign in successful:', data.user?.id);

    return c.json({ 
      success: true,
      userId: data.user?.id,
      email: data.user?.email,
      message: 'Sign in test successful' 
    });

  } catch (error) {
    console.log('Test sign in error:', error);
    return c.json({ error: 'Internal server error during sign in test' }, 500);
  }
});

// Get user profile
app.get('/make-server-2f76dc5a/auth/profile', requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const supabaseUser = c.get('user');
    let userInfo = await kv.get(`user:${userId}`);
    
    if (!userInfo) {
      // If user doesn't exist in KV store, create from Supabase user data
      console.log('User not found in KV store, creating from Supabase data:', supabaseUser);
      userInfo = {
        id: supabaseUser.id,
        name: supabaseUser.user_metadata?.name || supabaseUser.email || 'User',
        email: supabaseUser.email,
        createdAt: new Date().toISOString()
      };
      
      // Store in KV for future use
      await kv.set(`user:${userId}`, userInfo);
    }

    return c.json({ user: userInfo });
  } catch (error) {
    console.log('Profile fetch error:', error);
    return c.json({ error: 'Failed to fetch user profile' }, 500);
  }
});

// Upload document
app.post('/make-server-2f76dc5a/documents/upload', requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const { name, type, content, language } = await c.req.json();

    if (!name || !type || !content || !language) {
      return c.json({ error: 'Name, type, content, and language are required' }, 400);
    }

    const documentId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const document: Document = {
      id: documentId,
      userId,
      name,
      type,
      content,
      language,
      uploadDate: new Date().toISOString(),
      status: 'analyzing'
    };

    // Store document in KV store
    await kv.set(`document:${documentId}`, document);
    
    // Add to user's document list
    const userDocsKey = `user_documents:${userId}`;
    const userDocs = await kv.get(userDocsKey) || [];
    userDocs.unshift(documentId);
    await kv.set(userDocsKey, userDocs);

    // Start AI analysis (async)
    analyzeDocumentAsync(documentId, content, type, language);

    return c.json({ document });

  } catch (error) {
    console.log('Document upload error:', error);
    return c.json({ error: 'Failed to upload document' }, 500);
  }
});

// Async document analysis
const analyzeDocumentAsync = async (documentId: string, content: string, type: string, language: string) => {
  try {
    const analysis = await analyzeDocumentWithAI(content, type, language);
    
    // Update document with analysis
    const document = await kv.get(`document:${documentId}`);
    if (document) {
      const updatedDocument = {
        ...document,
        status: 'completed' as const,
        analysis
      };
      await kv.set(`document:${documentId}`, updatedDocument);
    }
  } catch (error) {
    console.log('Document analysis error:', error);
    
    // Update document status to error
    const document = await kv.get(`document:${documentId}`);
    if (document) {
      const updatedDocument = {
        ...document,
        status: 'error' as const
      };
      await kv.set(`document:${documentId}`, updatedDocument);
    }
  }
};

// Get user documents
app.get('/make-server-2f76dc5a/documents', requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const userDocsKey = `user_documents:${userId}`;
    const documentIds = await kv.get(userDocsKey) || [];
    
    const documents = [];
    for (const docId of documentIds) {
      const doc = await kv.get(`document:${docId}`);
      if (doc) {
        documents.push(doc);
      }
    }

    return c.json({ documents });

  } catch (error) {
    console.log('Get documents error:', error);
    return c.json({ error: 'Failed to fetch documents' }, 500);
  }
});

// Get specific document
app.get('/make-server-2f76dc5a/documents/:id', requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const documentId = c.req.param('id');
    
    const document = await kv.get(`document:${documentId}`);
    
    if (!document) {
      return c.json({ error: 'Document not found' }, 404);
    }

    if (document.userId !== userId) {
      return c.json({ error: 'Access denied' }, 403);
    }

    return c.json({ document });

  } catch (error) {
    console.log('Get document error:', error);
    return c.json({ error: 'Failed to fetch document' }, 500);
  }
});

// Delete document
app.delete('/make-server-2f76dc5a/documents/:id', requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const documentId = c.req.param('id');
    
    const document = await kv.get(`document:${documentId}`);
    
    if (!document) {
      return c.json({ error: 'Document not found' }, 404);
    }

    if (document.userId !== userId) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Delete document
    await kv.del(`document:${documentId}`);
    
    // Remove from user's document list
    const userDocsKey = `user_documents:${userId}`;
    const userDocs = await kv.get(userDocsKey) || [];
    const filteredDocs = userDocs.filter((id: string) => id !== documentId);
    await kv.set(userDocsKey, filteredDocs);

    return c.json({ message: 'Document deleted successfully' });

  } catch (error) {
    console.log('Delete document error:', error);
    return c.json({ error: 'Failed to delete document' }, 500);
  }
});

// File upload endpoint
app.post('/make-server-2f76dc5a/upload/file', requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }

    const bucketName = 'make-2f76dc5a-legal-documents';
    const fileName = `${userId}/${Date.now()}_${file.name}`;
    
    // Upload file to Supabase Storage
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file);

    if (error) {
      console.log('File upload error:', error);
      return c.json({ error: 'Failed to upload file' }, 500);
    }

    // Create signed URL for the file
    const { data: urlData } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(fileName, 3600); // 1 hour expiry

    return c.json({ 
      fileName: file.name,
      filePath: data.path,
      fileUrl: urlData?.signedUrl,
      message: 'File uploaded successfully' 
    });

  } catch (error) {
    console.log('File upload error:', error);
    return c.json({ error: 'Failed to upload file' }, 500);
  }
});

// Get document analytics
app.get('/make-server-2f76dc5a/analytics', requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const userDocsKey = `user_documents:${userId}`;
    const documentIds = await kv.get(userDocsKey) || [];
    
    const analytics = {
      totalDocuments: documentIds.length,
      documentsByType: {} as Record<string, number>,
      documentsByStatus: { analyzing: 0, completed: 0, error: 0 },
      documentsByComplexity: { low: 0, medium: 0, high: 0 },
      recentActivity: []
    };

    for (const docId of documentIds.slice(0, 50)) { // Limit to avoid performance issues
      const doc = await kv.get(`document:${docId}`);
      if (doc) {
        // Count by type
        analytics.documentsByType[doc.type] = (analytics.documentsByType[doc.type] || 0) + 1;
        
        // Count by status
        analytics.documentsByStatus[doc.status]++;
        
        // Count by complexity
        if (doc.analysis?.complexity) {
          analytics.documentsByComplexity[doc.analysis.complexity]++;
        }
      }
    }

    return c.json({ analytics });

  } catch (error) {
    console.log('Analytics error:', error);
    return c.json({ error: 'Failed to fetch analytics' }, 500);
  }
});

// Translation endpoint
app.post('/make-server-2f76dc5a/translate', requireAuth, async (c) => {
  try {
    const { text, targetLanguage } = await c.req.json();
    
    if (!text || !targetLanguage) {
      return c.json({ error: 'Text and target language are required' }, 400);
    }

    // Mock translation (in production, would use Google Translate API or similar)
    const translation = `[Translated to ${targetLanguage}] ${text}`;
    
    return c.json({ translation });

  } catch (error) {
    console.log('Translation error:', error);
    return c.json({ error: 'Failed to translate text' }, 500);
  }
});

console.log('Legal Document Analysis Server starting...');

serve(app.fetch);