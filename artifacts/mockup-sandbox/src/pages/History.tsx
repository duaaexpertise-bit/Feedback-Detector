import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { MessageSquare, Search, Trash2, ArrowLeft, Filter } from 'lucide-react';
import { api, HistoryItem } from '../lib/api';
import { toast } from 'sonner';

export default function History() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<HistoryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<'all' | 'positive' | 'neutral' | 'negative'>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    filterHistory();
  }, [history, searchTerm, sentimentFilter]);

  const loadHistory = async () => {
    try {
      const data = await api.getHistory();
      setHistory(data);
    } catch (error) {
      toast.error('Failed to load history');
    } finally {
      setIsLoading(false);
    }
  };

  const filterHistory = () => {
    let filtered = history;

    if (searchTerm) {
      filtered = filtered.filter(
        (item) =>
          item.body.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (item.subject && item.subject.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (item.sender && item.sender.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (sentimentFilter !== 'all') {
      filtered = filtered.filter((item) => item.sentiment === sentimentFilter);
    }

    setFilteredHistory(filtered);
  };

  const handleDelete = async (id: string) => {
    // Note: Delete endpoint not implemented in backend yet
    toast.info('Delete feature coming soon');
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
                <span className="text-xl font-bold">History</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/analyzer">
                <Button variant="ghost">Analyzer</Button>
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
          <h1 className="text-3xl font-bold mb-2">Analysis History</h1>
          <p className="text-gray-600">View and manage your past feedback analyses</p>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by text, subject, or sender..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={sentimentFilter === 'all' ? 'default' : 'outline'}
                  onClick={() => setSentimentFilter('all')}
                  size="sm"
                >
                  All
                </Button>
                <Button
                  variant={sentimentFilter === 'positive' ? 'default' : 'outline'}
                  onClick={() => setSentimentFilter('positive')}
                  size="sm"
                  className={sentimentFilter === 'positive' ? 'bg-green-600' : ''}
                >
                  Positive
                </Button>
                <Button
                  variant={sentimentFilter === 'neutral' ? 'default' : 'outline'}
                  onClick={() => setSentimentFilter('neutral')}
                  size="sm"
                  className={sentimentFilter === 'neutral' ? 'bg-gray-600' : ''}
                >
                  Neutral
                </Button>
                <Button
                  variant={sentimentFilter === 'negative' ? 'default' : 'outline'}
                  onClick={() => setSentimentFilter('negative')}
                  size="sm"
                  className={sentimentFilter === 'negative' ? 'bg-red-600' : ''}
                >
                  Negative
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* History List */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-500">Loading history...</div>
        ) : filteredHistory.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {history.length === 0 ? 'No History Yet' : 'No Results Found'}
              </h3>
              <p className="text-gray-600 mb-4">
                {history.length === 0
                  ? 'Start analyzing feedback to build your history'
                  : 'Try adjusting your search or filters'}
              </p>
              {history.length === 0 && (
                <Link to="/analyzer">
                  <Button>Go to Analyzer</Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredHistory.map((item) => (
              <Card key={item.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        {item.subject && (
                          <h3 className="font-semibold text-lg truncate">{item.subject}</h3>
                        )}
                        {item.sender && (
                          <span className="text-sm text-gray-500">from {item.sender}</span>
                        )}
                      </div>
                      <p className="text-gray-700 mb-3 line-clamp-3">{item.body}</p>
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <Badge className={getSentimentColor(item.sentiment)}>
                          {item.sentiment}
                        </Badge>
                        <Badge className={getUrgencyColor(item.urgency)}>{item.urgency} urgency</Badge>
                        <span className="text-sm text-gray-500">
                          {new Date(item.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {item.indicators && item.indicators.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.indicators.slice(0, 3).map((indicator, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              "{indicator}"
                            </Badge>
                          ))}
                          {item.indicators.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{item.indicators.length - 3} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(item.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
