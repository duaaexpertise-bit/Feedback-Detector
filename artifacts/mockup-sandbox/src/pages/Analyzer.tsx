import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { MessageSquare, Loader2, Copy, RefreshCw, Send, ArrowLeft } from 'lucide-react';
import { api, AnalysisResult } from '../lib/api';
import { toast } from 'sonner';

export default function Analyzer() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [sender, setSender] = useState('');
  const [subject, setSubject] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleAnalyze = async () => {
    if (!text.trim()) {
      toast.error('Please enter some text to analyze');
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await api.analyze(text, sender, subject);
      setResult(response);
      toast.success('Analysis complete!');
    } catch (error) {
      toast.error('Failed to analyze text. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopy = (content: string) => {
    navigator.clipboard.writeText(content);
    toast.success('Copied to clipboard!');
  };

  const handleRegenerate = async () => {
    setIsAnalyzing(true);
    try {
      const response = await api.analyze(text, sender, subject);
      setResult(response);
      toast.success('Regenerated!');
    } catch (error) {
      toast.error('Failed to regenerate. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'negative':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Navigation */}
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div className="flex items-center space-x-2">
                <MessageSquare className="h-8 w-8 text-blue-600" />
                <span className="text-xl font-bold">Feedback Analyzer</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/history">
                <Button variant="ghost">History</Button>
              </Link>
              <Link to="/dashboard">
                <Button variant="ghost">Dashboard</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Feedback Analyzer</h1>
          <p className="text-gray-600">Analyze customer feedback and generate AI-powered responses</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <Card>
            <CardHeader>
              <CardTitle>Input</CardTitle>
              <CardDescription>Paste or type the feedback you want to analyze</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="sender">Sender (optional)</Label>
                <Input
                  id="sender"
                  placeholder="John Doe"
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  disabled={isAnalyzing}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject (optional)</Label>
                <Input
                  id="subject"
                  placeholder="Regarding my recent purchase"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  disabled={isAnalyzing}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="text">Feedback Text</Label>
                <Textarea
                  id="text"
                  placeholder="Paste the customer feedback here..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  disabled={isAnalyzing}
                  rows={12}
                  className="resize-none"
                />
              </div>
              <Button
                onClick={handleAnalyze}
                disabled={isAnalyzing || !text.trim()}
                className="w-full"
                size="lg"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-5 w-5" />
                    Analyze Feedback
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Results Section */}
          <div className="space-y-6">
            {result ? (
              <>
                {/* Sentiment Analysis */}
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle>Sentiment Analysis</CardTitle>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleRegenerate}
                        disabled={isAnalyzing}
                      >
                        <RefreshCw className={`h-4 w-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-4">
                      <Badge className={`text-lg px-4 py-2 ${getSentimentColor(result.sentiment)}`}>
                        {result.sentiment.toUpperCase()}
                      </Badge>
                      <div className="flex-1">
                        <div className="flex justify-between text-sm mb-1">
                          <span>Confidence</span>
                          <span className="font-medium">{result.confidence}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${result.confidence}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">Urgency:</span>
                      <Badge className={getUrgencyColor(result.urgency)}>{result.urgency}</Badge>
                    </div>
                    <div>
                      <Label className="text-sm text-gray-600 mb-2 block">Key Indicators</Label>
                      <div className="flex flex-wrap gap-2">
                        {result.indicators.map((indicator, index) => (
                          <Badge key={index} variant="outline" className="text-sm">
                            "{indicator}"
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm text-gray-600 mb-2 block">Suggested Action</Label>
                      <p className="text-sm font-medium text-blue-600">{result.suggestedAction}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* AI Replies */}
                <Card>
                  <CardHeader>
                    <CardTitle>AI-Generated Replies</CardTitle>
                    <CardDescription>Professional responses tailored to the feedback</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="short">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="short">Short Reply</TabsTrigger>
                        <TabsTrigger value="detailed">Detailed Reply</TabsTrigger>
                      </TabsList>
                      <TabsContent value="short" className="mt-4">
                        <div className="relative">
                          <Textarea
                            value={result.shortReply}
                            readOnly
                            rows={6}
                            className="resize-none pr-10"
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2"
                            onClick={() => handleCopy(result.shortReply)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </TabsContent>
                      <TabsContent value="detailed" className="mt-4">
                        <div className="relative">
                          <Textarea
                            value={result.detailedReply}
                            readOnly
                            rows={12}
                            className="resize-none pr-10"
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2"
                            onClick={() => handleCopy(result.detailedReply)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="h-full flex items-center justify-center">
                <CardContent className="text-center py-12">
                  <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Analysis Yet</h3>
                  <p className="text-gray-600 mb-4">
                    Enter feedback text and click analyze to see AI-powered insights
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
