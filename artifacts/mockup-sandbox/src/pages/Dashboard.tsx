import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { MessageSquare, BarChart3, Clock, TrendingUp, LogOut, User, Settings } from 'lucide-react';
import { api, HistoryItem } from '../lib/api';
import { getUser, removeToken, removeUser } from '../lib/auth';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = {
  positive: '#22c55e',
  neutral: '#64748b',
  negative: '#ef4444',
};

export default function Dashboard() {
  const navigate = useNavigate();
  const user = getUser();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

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

  const handleLogout = () => {
    removeToken();
    removeUser();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const sentimentCounts = history.reduce(
    (acc, item) => {
      acc[item.sentiment as keyof typeof acc] = (acc[item.sentiment as keyof typeof acc] || 0) + 1;
      return acc;
    },
    { positive: 0, neutral: 0, negative: 0 }
  );

  const pieData = [
    { name: 'Positive', value: sentimentCounts.positive, color: COLORS.positive },
    { name: 'Neutral', value: sentimentCounts.neutral, color: COLORS.neutral },
    { name: 'Negative', value: sentimentCounts.negative, color: COLORS.negative },
  ].filter((item) => item.value > 0);

  const weeklyData = [
    { name: 'Mon', analyses: history.filter((h) => new Date(h.createdAt).getDay() === 1).length },
    { name: 'Tue', analyses: history.filter((h) => new Date(h.createdAt).getDay() === 2).length },
    { name: 'Wed', analyses: history.filter((h) => new Date(h.createdAt).getDay() === 3).length },
    { name: 'Thu', analyses: history.filter((h) => new Date(h.createdAt).getDay() === 4).length },
    { name: 'Fri', analyses: history.filter((h) => new Date(h.createdAt).getDay() === 5).length },
    { name: 'Sat', analyses: history.filter((h) => new Date(h.createdAt).getDay() === 6).length },
    { name: 'Sun', analyses: history.filter((h) => new Date(h.createdAt).getDay() === 0).length },
  ];

  const recentAnalyses = history.slice(0, 5);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Navigation */}
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <MessageSquare className="h-8 w-8 text-blue-600" />
              <span className="text-xl font-bold">Feedback Detector</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/analyzer">
                <Button variant="ghost">Analyzer</Button>
              </Link>
              <Link to="/history">
                <Button variant="ghost">History</Button>
              </Link>
              <Link to="/settings">
                <Button variant="ghost" size="icon">
                  <Settings className="h-5 w-5" />
                </Button>
              </Link>
              <Button variant="ghost" size="icon" onClick={handleLogout}>
                <LogOut className="h-5 w-5" />
              </Button>
              <div className="flex items-center space-x-2 pl-4 border-l">
                <User className="h-5 w-5 text-gray-600" />
                <span className="text-sm font-medium">{user?.name}</span>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
          <p className="text-gray-600">Overview of your feedback analysis</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Analyses</CardTitle>
              <BarChart3 className="h-4 w-4 text-gray-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{history.length}</div>
              <p className="text-xs text-gray-600 mt-1">All time</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Positive</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{sentimentCounts.positive}</div>
              <p className="text-xs text-gray-600 mt-1">
                {history.length > 0 ? Math.round((sentimentCounts.positive / history.length) * 100) : 0}% of total
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Neutral</CardTitle>
              <Clock className="h-4 w-4 text-gray-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-600">{sentimentCounts.neutral}</div>
              <p className="text-xs text-gray-600 mt-1">
                {history.length > 0 ? Math.round((sentimentCounts.neutral / history.length) * 100) : 0}% of total
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Negative</CardTitle>
              <TrendingUp className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{sentimentCounts.negative}</div>
              <p className="text-xs text-gray-600 mt-1">
                {history.length > 0 ? Math.round((sentimentCounts.negative / history.length) * 100) : 0}% of total
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Sentiment Distribution</CardTitle>
              <CardDescription>Overview of sentiment analysis results</CardDescription>
            </CardHeader>
            <CardContent>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-gray-500">
                  No data available
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Weekly Activity</CardTitle>
              <CardDescription>Analyses per day this week</CardDescription>
            </CardHeader>
            <CardContent>
              {history.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="analyses" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-gray-500">
                  No data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Analyses */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Recent Analyses</CardTitle>
                <CardDescription>Your latest feedback analyses</CardDescription>
              </div>
              <Link to="/history">
                <Button variant="outline">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : recentAnalyses.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No analyses yet. Start by analyzing some feedback!</p>
                <Link to="/analyzer">
                  <Button className="mt-4">Go to Analyzer</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {recentAnalyses.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.subject || 'No subject'}</p>
                      <p className="text-sm text-gray-600 truncate">{item.body.slice(0, 100)}...</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(item.createdAt).toLocaleDateString()} • {item.sender || 'Unknown sender'}
                      </p>
                    </div>
                    <div className="ml-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          item.sentiment === 'positive'
                            ? 'bg-green-100 text-green-800'
                            : item.sentiment === 'negative'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {item.sentiment}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
