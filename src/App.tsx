import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Textarea } from './components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { Progress } from './components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from './components/ui/avatar';
import { toast } from "sonner@2.0.3";
import { 
  FileText, 
  Upload, 
  Brain, 
  Globe, 
  Shield, 
  Scale, 
  BookOpen, 
  Users, 
  Eye,
  Languages,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Clock,
  Zap,
  LogOut,
  UserPlus,
  BarChart3,
  Trash2
} from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './utils/supabase/info';

// Supabase client
const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey
);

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

interface Analytics {
  totalDocuments: number;
  documentsByType: Record<string, number>;
  documentsByStatus: { analyzing: number; completed: number; error: number };
  documentsByComplexity: { low: number; medium: number; high: number };
}

// Constants
const documentTypes = [
  { id: 'contract', name: 'Contracts', icon: FileText, color: 'bg-blue-500' },
  { id: 'agreement', name: 'Agreements', icon: Shield, color: 'bg-green-500' },
  { id: 'legal-notice', name: 'Legal Notices', icon: AlertCircle, color: 'bg-yellow-500' },
  { id: 'court-document', name: 'Court Documents', icon: Scale, color: 'bg-purple-500' },
  { id: 'regulation', name: 'Regulations', icon: BookOpen, color: 'bg-red-500' },
  { id: 'policy', name: 'Policies', icon: Users, color: 'bg-indigo-500' }
];

const languages = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦' }
];

// API functions
const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-2f76dc5a`;

const apiCall = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${publicAnonKey}`,
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
};

const authApiCall = async (endpoint: string, token: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
};

// Components
const AnimatedBackground: React.FC = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none">
    <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50" />
    {[...Array(5)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute rounded-full mix-blend-multiply filter blur-xl opacity-70"
        style={{
          background: `linear-gradient(45deg, hsl(${200 + i * 30}, 70%, 60%), hsl(${250 + i * 20}, 80%, 70%))`,
          width: `${200 + i * 100}px`,
          height: `${200 + i * 100}px`,
        }}
        animate={{
          x: [0, 100, 0],
          y: [0, -100, 0],
          scale: [1, 1.2, 1],
        }}
        transition={{
          duration: 10 + i * 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        initial={{
          x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1200),
          y: Math.random() * (typeof window !== 'undefined' ? window.innerHeight : 800),
        }}
      />
    ))}
  </div>
);

const LoginPage: React.FC<{ onLogin: (user: User, token: string) => void }> = ({ onLogin }) => {
  const [email, setEmail] = useState('test@example.com');
  const [password, setPassword] = useState('password123');
  const [name, setName] = useState('Test User');
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true); // Start with sign up
  const [debugInfo, setDebugInfo] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isSignUp) {
        // Register new user
        console.log('Attempting to register user:', email);
        const response = await apiCall('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, name }),
        });
        
        console.log('Registration response:', response);
        toast.success('Account created successfully! Now signing you in...');
        // Automatically sign in after successful registration
        try {
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (signInError) throw signInError;

          if (signInData.session?.access_token) {
            try {
              const { user: userProfile } = await authApiCall('/auth/profile', signInData.session.access_token);
              onLogin(userProfile, signInData.session.access_token);
              toast.success('Signed in successfully!');
              return;
            } catch (profileError: any) {
              // If profile fetch fails, create a basic user object
              const basicUser: User = {
                id: signInData.user?.id || '',
                name: signInData.user?.user_metadata?.name || signInData.user?.email || 'User',
                email: signInData.user?.email || '',
              };
              onLogin(basicUser, signInData.session.access_token);
              toast.success('Signed in successfully!');
              return;
            }
          }
        } catch (autoSignInError: any) {
          console.error('Auto sign-in after registration failed:', autoSignInError);
          toast.success('Account created! Please sign in manually.');
          setIsSignUp(false);
        }
      } else {
        // Sign in existing user
        console.log('Attempting to sign in user:', email);
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          console.error('Supabase sign in error:', error);
          throw error;
        }

        console.log('Supabase sign in successful:', data);

        if (data.session?.access_token) {
          console.log('Fetching user profile...');
          try {
            const { user: userProfile } = await authApiCall('/auth/profile', data.session.access_token);
            console.log('User profile fetched:', userProfile);
            onLogin(userProfile, data.session.access_token);
            toast.success('Signed in successfully!');
          } catch (profileError: any) {
            console.error('Profile fetch error:', profileError);
            // If profile fetch fails, create a basic user object from Supabase data
            const basicUser: User = {
              id: data.user?.id || '',
              name: data.user?.user_metadata?.name || data.user?.email || 'User',
              email: data.user?.email || '',
            };
            onLogin(basicUser, data.session.access_token);
            toast.success('Signed in successfully!');
          }
        } else {
          throw new Error('No session token received');
        }
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      
      if (error.message?.includes('Invalid login credentials')) {
        if (isSignUp) {
          toast.error('Registration failed: ' + error.message);
        } else {
          toast.error('Account not found. Please create an account first or check your credentials.');
          setIsSignUp(true); // Switch to sign up mode
        }
      } else {
        toast.error(error.message || 'Authentication failed');
      }
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <AnimatedBackground />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md relative z-10"
      >
        <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-2xl">
          <CardHeader className="text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: "spring" }}
              className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4"
            >
              <Scale className="w-8 h-8 text-white" />
            </motion.div>
            <CardTitle className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              LegalAI Analyzer
            </CardTitle>
            <CardDescription className="text-center">
              {isSignUp ? 'Create your account to get started' : 'Sign in to your account'}
            </CardDescription>
            {isSignUp && (
              <div className="text-xs text-blue-600 bg-blue-50 p-2 rounded-lg">
                <p>👋 First time? We'll create your account and sign you in automatically!</p>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAuth} className="space-y-4">
              {isSignUp && (
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </div>
              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                disabled={isLoading}
              >
                {isLoading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                  />
                ) : isSignUp ? (
                  <>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Create Account & Sign In
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
              
              {isSignUp && (
                <Button 
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    // Quick demo account creation
                    const demoEmail = `demo${Date.now()}@example.com`;
                    const demoPassword = 'demo123456';
                    const demoName = 'Demo User';
                    
                    setEmail(demoEmail);
                    setPassword(demoPassword);
                    setName(demoName);
                    
                    // Auto-submit the form
                    setTimeout(() => {
                      const form = document.querySelector('form');
                      if (form) {
                        const event = new Event('submit', { bubbles: true, cancelable: true });
                        form.dispatchEvent(event);
                      }
                    }, 100);
                  }}
                  disabled={isLoading}
                >
                  🚀 Quick Demo Account
                </Button>
              )}
              
              <div className="text-center space-y-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setPassword('');
                  }}
                  className="text-sm"
                >
                  {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
                </Button>
                
                <div className="text-xs text-gray-500 space-y-1">
                  {isSignUp ? (
                    <p>✨ Demo credentials pre-filled for easy testing</p>
                  ) : (
                    <p>Don't have an account? Create one above ↑</p>
                  )}
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

const Dashboard: React.FC<{ 
  user: User; 
  token: string;
  onLogout: () => void;
}> = ({ user, token, onLogout }) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [selectedDocType, setSelectedDocType] = useState('');
  const [uploadMethod, setUploadMethod] = useState('text');
  const [documentText, setDocumentText] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Load documents and analytics on mount
  useEffect(() => {
    loadDocuments();
    loadAnalytics();
    
    // Poll for document status updates
    const interval = setInterval(() => {
      loadDocuments();
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);

  const loadDocuments = async () => {
    try {
      const { documents: docs } = await authApiCall('/documents', token);
      setDocuments(docs);
    } catch (error: any) {
      console.error('Failed to load documents:', error);
      toast.error('Failed to load documents');
    }
  };

  const loadAnalytics = async () => {
    try {
      const { analytics: analyticsData } = await authApiCall('/analytics', token);
      setAnalytics(analyticsData);
    } catch (error: any) {
      console.error('Failed to load analytics:', error);
    }
  };

  const handleDocumentUpload = async () => {
    if (!documentText.trim() || !selectedDocType || !documentName.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsAnalyzing(true);
    setUploadProgress(0);

    try {
      // Start progress animation
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 300);

      const { document } = await authApiCall('/documents/upload', token, {
        method: 'POST',
        body: JSON.stringify({
          name: documentName,
          type: selectedDocType,
          content: documentText,
          language: selectedLanguage,
        }),
      });

      setUploadProgress(100);
      clearInterval(progressInterval);
      
      // Add to documents list
      setDocuments(prev => [document, ...prev]);
      
      // Reset form
      setDocumentText('');
      setDocumentName('');
      setSelectedDocType('');
      
      toast.success('Document uploaded successfully! AI analysis started.');
      
      // Reload analytics
      loadAnalytics();

    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload document');
    }

    setIsAnalyzing(false);
    setUploadProgress(0);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setDocumentName(file.name);
      
      // For demo, read as text - in production would handle different file types
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setDocumentText(content || 'File content extracted successfully...');
        toast.success('File content extracted successfully!');
      };
      reader.readAsText(file);
      
    } catch (error: any) {
      console.error('File upload error:', error);
      toast.error('Failed to process file');
    }
  };

  const handleDeleteDocument = async (documentId: string) => {
    try {
      await authApiCall(`/documents/${documentId}`, token, {
        method: 'DELETE',
      });
      
      setDocuments(prev => prev.filter(doc => doc.id !== documentId));
      setSelectedDocument(null);
      toast.success('Document deleted successfully');
      loadAnalytics();
      
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error(error.message || 'Failed to delete document');
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      onLogout();
      toast.success('Signed out successfully');
    } catch (error: any) {
      console.error('Logout error:', error);
      onLogout(); // Logout anyway
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 relative">
      <AnimatedBackground />
      
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mr-3"
              >
                <Scale className="w-6 h-6 text-white" />
              </motion.div>
              <h1 className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                LegalAI Analyzer
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                <SelectTrigger className="w-40">
                  <Globe className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {languages.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      <span className="mr-2">{lang.flag}</span>
                      {lang.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <div className="flex items-center space-x-3">
                <Avatar>
                  <AvatarImage src={user.avatar} />
                  <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="hidden sm:block text-sm">
                  <p className="font-medium">{user.name}</p>
                  <p className="text-gray-500 text-xs">{user.email}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {/* Analytics Section */}
        {analytics && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
          >
            <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-xl">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <BarChart3 className="w-8 h-8 text-blue-500" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Documents</p>
                    <p className="text-2xl font-bold text-gray-900">{analytics.totalDocuments}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-xl">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <CheckCircle className="w-8 h-8 text-green-500" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Completed</p>
                    <p className="text-2xl font-bold text-gray-900">{analytics.documentsByStatus.completed}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-xl">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Clock className="w-8 h-8 text-yellow-500" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Analyzing</p>
                    <p className="text-2xl font-bold text-gray-900">{analytics.documentsByStatus.analyzing}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-xl">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <AlertCircle className="w-8 h-8 text-red-500" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">High Complexity</p>
                    <p className="text-2xl font-bold text-gray-900">{analytics.documentsByComplexity.high}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-8"
        >
          {/* Upload Section */}
          <div className="lg:col-span-2">
            <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Upload Document
                </CardTitle>
                <CardDescription>
                  Upload your legal document for AI-powered analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Document Type</Label>
                    <Select value={selectedDocType} onValueChange={setSelectedDocType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select document type" />
                      </SelectTrigger>
                      <SelectContent>
                        {documentTypes.map((type) => (
                          <SelectItem key={type.id} value={type.id}>
                            <div className="flex items-center gap-2">
                              <type.icon className="w-4 h-4" />
                              {type.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Document Name</Label>
                    <Input
                      value={documentName}
                      onChange={(e) => setDocumentName(e.target.value)}
                      placeholder="Enter document name"
                    />
                  </div>
                </div>

                <Tabs value={uploadMethod} onValueChange={setUploadMethod}>
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="text">Paste Text</TabsTrigger>
                    <TabsTrigger value="file">Upload File</TabsTrigger>
                    <TabsTrigger value="scan">Scan Document</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="text" className="space-y-4">
                    <Textarea
                      placeholder="Paste your legal document text here..."
                      className="min-h-[200px]"
                      value={documentText}
                      onChange={(e) => setDocumentText(e.target.value)}
                    />
                  </TabsContent>
                  
                  <TabsContent value="file" className="space-y-4">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      <input
                        type="file"
                        onChange={handleFileUpload}
                        accept=".txt,.pdf,.doc,.docx"
                        className="hidden"
                        id="file-upload"
                      />
                      <label htmlFor="file-upload" className="cursor-pointer">
                        <Upload className="w-10 h-10 mx-auto mb-4 text-gray-400" />
                        <p className="text-gray-600">Click to upload or drag and drop</p>
                        <p className="text-sm text-gray-400 mt-2">PDF, DOC, DOCX, TXT files supported</p>
                      </label>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="scan" className="space-y-4">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      <Eye className="w-10 h-10 mx-auto mb-4 text-gray-400" />
                      <p className="text-gray-600">Camera scan functionality</p>
                      <p className="text-sm text-gray-400 mt-2">Use your device camera to scan documents</p>
                      <Button variant="outline" className="mt-4">
                        Open Camera Scanner
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>

                {isAnalyzing && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Brain className="w-4 h-4 animate-pulse text-blue-500" />
                      <span className="text-sm">Analyzing document with AI...</span>
                    </div>
                    <Progress value={uploadProgress} className="h-2" />
                  </div>
                )}

                <Button 
                  onClick={handleDocumentUpload}
                  disabled={!documentText.trim() || !selectedDocType || !documentName.trim() || isAnalyzing}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                >
                  {isAnalyzing ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"
                      />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Analyze Document
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Document Types */}
            <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-xl">
              <CardHeader>
                <CardTitle>Document Types</CardTitle>
                <CardDescription>
                  We support analysis of various legal documents
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {documentTypes.map((type) => (
                    <motion.div
                      key={type.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`${type.color} rounded-lg p-3 text-white cursor-pointer`}
                      onClick={() => setSelectedDocType(type.id)}
                    >
                      <type.icon className="w-6 h-6 mb-2" />
                      <p className="text-sm">{type.name}</p>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Documents */}
            <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-xl">
              <CardHeader>
                <CardTitle>Recent Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {documents.slice(0, 5).map((doc) => (
                    <motion.div
                      key={doc.id}
                      whileHover={{ scale: 1.02 }}
                      className="flex items-center justify-between p-3 rounded-lg border cursor-pointer hover:bg-gray-50"
                      onClick={() => setSelectedDocument(doc)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FileText className="w-4 h-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{doc.name}</p>
                          <p className="text-xs text-gray-500">{doc.type}</p>
                        </div>
                      </div>
                      <Badge variant={doc.status === 'completed' ? 'default' : doc.status === 'analyzing' ? 'secondary' : 'destructive'}>
                        {doc.status === 'completed' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {doc.status === 'analyzing' && <Clock className="w-3 h-3 mr-1" />}
                        {doc.status === 'error' && <AlertCircle className="w-3 h-3 mr-1" />}
                        {doc.status}
                      </Badge>
                    </motion.div>
                  ))}
                  {documents.length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-4">
                      No documents yet. Upload your first document above!
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </motion.div>

        {/* Document Analysis Results */}
        {documents.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8"
          >
            <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5" />
                  AI Analysis Results
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {documents.filter(doc => doc.status === 'completed').map((doc) => (
                    <motion.div
                      key={doc.id}
                      whileHover={{ scale: 1.02 }}
                      className="border rounded-lg p-4 cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => setSelectedDocument(doc)}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-medium">{doc.name}</h3>
                        <Badge variant={doc.analysis?.complexity === 'high' ? 'destructive' : doc.analysis?.complexity === 'medium' ? 'secondary' : 'default'}>
                          {doc.analysis?.complexity} complexity
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                        {doc.analysis?.summary}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          {doc.analysis?.keyPoints.length} key points
                        </span>
                        <span className="flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {doc.analysis?.legalRisks.length} risks
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
                {documents.filter(doc => doc.status === 'completed').length === 0 && (
                  <p className="text-gray-500 text-center py-8">
                    No completed analysis yet. Upload a document to get started!
                  </p>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>

      {/* Document Detail Modal */}
      <AnimatePresence>
        {selectedDocument && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedDocument(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-lg max-w-4xl max-h-[90vh] overflow-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold">{selectedDocument.name}</h2>
                  <div className="flex items-center gap-2">
                    <Badge>{selectedDocument.type}</Badge>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleDeleteDocument(selectedDocument.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedDocument(null)}>
                      ×
                    </Button>
                  </div>
                </div>

                {selectedDocument.analysis ? (
                  <Tabs defaultValue="summary" className="w-full">
                    <TabsList className="grid w-full grid-cols-5">
                      <TabsTrigger value="summary">Summary</TabsTrigger>
                      <TabsTrigger value="keypoints">Key Points</TabsTrigger>
                      <TabsTrigger value="risks">Risks</TabsTrigger>
                      <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
                      <TabsTrigger value="translation">Translation</TabsTrigger>
                    </TabsList>

                    <TabsContent value="summary" className="mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <FileText className="w-5 h-5" />
                            Document Summary
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-gray-700 leading-relaxed">
                            {selectedDocument.analysis.summary}
                          </p>
                          <div className="mt-4 flex items-center gap-4">
                            <Badge variant={selectedDocument.analysis.complexity === 'high' ? 'destructive' : selectedDocument.analysis.complexity === 'medium' ? 'secondary' : 'default'}>
                              {selectedDocument.analysis.complexity} complexity
                            </Badge>
                            <span className="text-sm text-gray-500">
                              Analyzed on {new Date(selectedDocument.uploadDate).toLocaleDateString()}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="keypoints" className="mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <CheckCircle className="w-5 h-5" />
                            Key Points
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-3">
                            {selectedDocument.analysis.keyPoints.map((point, index) => (
                              <motion.li
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className="flex items-start gap-3"
                              >
                                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                                <span className="text-gray-700">{point}</span>
                              </motion.li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="risks" className="mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <AlertCircle className="w-5 h-5" />
                            Legal Risks
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-3">
                            {selectedDocument.analysis.legalRisks.map((risk, index) => (
                              <motion.li
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className="flex items-start gap-3"
                              >
                                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                                <span className="text-gray-700">{risk}</span>
                              </motion.li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="recommendations" className="mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Zap className="w-5 h-5" />
                            Recommendations
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-3">
                            {selectedDocument.analysis.recommendations.map((rec, index) => (
                              <motion.li
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className="flex items-start gap-3"
                              >
                                <Zap className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
                                <span className="text-gray-700">{rec}</span>
                              </motion.li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="translation" className="mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Languages className="w-5 h-5" />
                            Translation
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {selectedDocument.analysis.translation ? (
                            <p className="text-gray-700 leading-relaxed">
                              {selectedDocument.analysis.translation}
                            </p>
                          ) : (
                            <p className="text-gray-500 italic">
                              Translation is available for documents in languages other than English.
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                ) : (
                  <div className="text-center py-8">
                    <Clock className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-gray-600">
                      {selectedDocument.status === 'analyzing' ? 'Analysis in progress...' : 'Analysis failed. Please try uploading again.'}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Main App Component
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string>('');

  // Check for existing session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        // First check if server is running
        console.log('Checking server health...');
        try {
          const health = await apiCall('/health');
          console.log('Server health check:', health);
        } catch (healthError) {
          console.error('Server health check failed:', healthError);
        }

        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.access_token) {
          console.log('Found existing session, fetching profile...');
          try {
            const { user: userProfile } = await authApiCall('/auth/profile', session.access_token);
            setUser(userProfile);
            setToken(session.access_token);
            console.log('Session restored successfully');
          } catch (error) {
            console.error('Failed to restore session:', error);
            // Clear invalid session
            await supabase.auth.signOut();
          }
        }
      } catch (error) {
        console.error('Session check error:', error);
      }
    };

    checkSession();
  }, []);

  const handleLogin = (userData: User, authToken: string) => {
    setUser(userData);
    setToken(authToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken('');
  };

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <Dashboard 
      user={user} 
      token={token}
      onLogout={handleLogout}
    />
  );
}