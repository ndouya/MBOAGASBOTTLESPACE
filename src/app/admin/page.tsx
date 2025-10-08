'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import AnalyticsDashboard from '@/components/admin/AnalyticsDashboard'
import { 
  Shield, 
  Users, 
  Package, 
  ShoppingCart, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Settings,
  Bell,
  Search,
  Filter,
  MoreVertical,
  Eye,
  Edit,
  Trash2,
  BarChart3,
  Database,
  UserCheck,
  DollarSign,
  Plus
} from 'lucide-react'

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('analytics')
  const [analytics, setAnalytics] = useState<any>(null)
  const [users, setUsers] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [systemStatus, setSystemStatus] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch analytics data
  const fetchAnalytics = async () => {
    try {
      const response = await fetch('/api/admin/analytics')
      if (!response.ok) throw new Error('Failed to fetch analytics')
      const data = await response.json()
      setAnalytics(data)
    } catch (err) {
      console.error('Error fetching analytics:', err)
      setError('Failed to load analytics data')
    }
  }

  // Fetch users data
  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/users?limit=5')
      if (!response.ok) throw new Error('Failed to fetch users')
      const data = await response.json()
      setUsers(data.users || [])
    } catch (err) {
      console.error('Error fetching users:', err)
    }
  }

  // Fetch orders data
  const fetchOrders = async () => {
    try {
      const response = await fetch('/api/admin/orders?limit=5')
      if (!response.ok) throw new Error('Failed to fetch orders')
      const data = await response.json()
      setOrders(data.orders || [])
    } catch (err) {
      console.error('Error fetching orders:', err)
    }
  }

  // Fetch system status
  const fetchSystemStatus = async () => {
    try {
      const response = await fetch('/api/admin/system')
      if (!response.ok) throw new Error('Failed to fetch system status')
      const data = await response.json()
      setSystemStatus(data)
    } catch (err) {
      console.error('Error fetching system status:', err)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([
        fetchAnalytics(),
        fetchUsers(),
        fetchOrders(),
        fetchSystemStatus()
      ])
      setLoading(false)
    }

    loadData()
  }, [])

  // Get stats from analytics or use defaults
  const stats = analytics ? [
    { 
      label: 'Total Users', 
      value: analytics.stats.totalUsers.value.toLocaleString(), 
      icon: <Users className="h-5 w-5" />, 
      change: analytics.stats.totalUsers.growth 
    },
    { 
      label: 'Total Orders', 
      value: analytics.stats.totalOrders.value.toLocaleString(), 
      icon: <ShoppingCart className="h-5 w-5" />, 
      change: analytics.stats.totalOrders.growth 
    },
    { 
      label: 'Revenue', 
      value: analytics.stats.revenue.formatted, 
      icon: <DollarSign className="h-5 w-5" />, 
      change: analytics.stats.revenue.growth 
    },
    { 
      label: 'Active Suppliers', 
      value: analytics.stats.activeSuppliers.value.toString(), 
      icon: <Package className="h-5 w-5" />, 
      change: analytics.stats.activeSuppliers.growth 
    }
  ] : [
    { label: 'Total Users', value: '0', icon: <Users className="h-5 w-5" />, change: '+0%' },
    { label: 'Total Orders', value: '0', icon: <ShoppingCart className="h-5 w-5" />, change: '+0%' },
    { label: 'Revenue', value: '0 FCFA', icon: <DollarSign className="h-5 w-5" />, change: '+0%' },
    { label: 'Active Suppliers', value: '0', icon: <Package className="h-5 w-5" />, change: '+0%' }
  ]

  const getStatusColor = (status: string) => {
    const colors = {
      'DELIVERED': 'bg-green-500',
      'OUT_FOR_DELIVERY': 'bg-blue-500',
      'PREPARING': 'bg-yellow-500',
      'PENDING': 'bg-orange-500',
      'CONFIRMED': 'bg-purple-500',
      'READY_FOR_DELIVERY': 'bg-indigo-500',
      'CANCELLED': 'bg-red-500',
      'Active': 'bg-green-500',
      'Inactive': 'bg-red-500'
    }
    return colors[status as keyof typeof colors] || 'bg-gray-500'
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-2">Error Loading Dashboard</h2>
          <p className="text-gray-600">{error}</p>
          <Button onClick={() => window.location.reload()} className="mt-4">
            Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Mboagasbottlespace Admin</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <Shield className="h-4 w-4 text-purple-600" />
                </div>
                <div>
                  <div className="text-sm font-medium">Admin User</div>
                  <div className="text-xs text-gray-500">admin@mboagas.cm</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Admin Dashboard 🛡️
          </h2>
          <p className="text-gray-600">
            Manage the entire gas delivery platform
          </p>
        </div>

        {/* Main Content with Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="analytics" className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center space-x-2">
              <Users className="h-4 w-4" />
              <span>Users</span>
            </TabsTrigger>
            <TabsTrigger value="orders" className="flex items-center space-x-2">
              <ShoppingCart className="h-4 w-4" />
              <span>Orders</span>
            </TabsTrigger>
            <TabsTrigger value="system" className="flex items-center space-x-2">
              <Database className="h-4 w-4" />
              <span>System</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analytics" className="space-y-6">
            <AnalyticsDashboard />
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            {/* Stats Overview */}
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              {stats.map((stat, index) => (
                <Card key={index}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                        <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                        <p className="text-xs text-green-600 mt-1">{stat.change}</p>
                      </div>
                      <div className="text-purple-600">
                        {stat.icon}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Users Management */}
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Manage all platform users</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center p-8">
                    <div className="text-gray-500">Loading users...</div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {users.map((user) => (
                      <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                            <Users className="h-5 w-5 text-gray-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{user.name || 'No Name'}</h3>
                            <p className="text-sm text-gray-600">{user.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4">
                          <Badge variant="outline">{user.role}</Badge>
                          <Badge className={getStatusColor(user.isActive ? 'Active' : 'Inactive') + ' text-white'}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          <div className="flex space-x-2">
                            <Button size="sm" variant="ghost">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                    {users.length === 0 && (
                      <div className="text-center text-gray-500 py-8">
                        No users found
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="orders" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Order Management</CardTitle>
                <CardDescription>Monitor and manage all orders</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center p-8">
                    <div className="text-gray-500">Loading orders...</div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <ShoppingCart className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold">Order {order.orderNumber}</h3>
                            <p className="text-sm text-gray-600">{order.client?.name || 'Unknown Client'}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="text-right">
                            <p className="font-bold">{(order.totalAmount / 1000).toFixed(1)}K FCFA</p>
                            <p className="text-sm text-gray-600">{new Date(order.createdAt).toLocaleDateString()}</p>
                          </div>
                          <Badge className={getStatusColor(order.status) + ' text-white'}>
                            {order.status.replace('_', ' ')}
                          </Badge>
                          <div className="flex space-x-2">
                            <Button size="sm" variant="ghost">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                    {orders.length === 0 && (
                      <div className="text-center text-gray-500 py-8">
                        No orders found
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="space-y-6">
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <div className="text-gray-500">Loading system status...</div>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>System Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {systemStatus?.systemStatus && Object.entries(systemStatus.systemStatus).map(([key, service]: [string, any]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                        <Badge className={`${service.status === 'online' || service.status === 'healthy' || service.status === 'connected' ? 'bg-green-500' : service.status === 'limited' ? 'bg-yellow-500' : 'bg-red-500'} text-white`}>
                          {service.status}
                        </Badge>
                      </div>
                    ))}
                    {!systemStatus?.systemStatus && (
                      <div className="text-center text-gray-500 py-4">
                        System status unavailable
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Platform Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {systemStatus?.settings ? (
                      <>
                        <div className="space-y-2">
                          <h4 className="font-semibold">Delivery Settings</h4>
                          <p className="text-sm text-gray-600">
                            Standard delivery fee: {systemStatus.settings.delivery.standardFee.toLocaleString()} {systemStatus.settings.delivery.currency}
                          </p>
                          <p className="text-sm text-gray-600">
                            Free delivery threshold: {systemStatus.settings.delivery.freeDeliveryThreshold.toLocaleString()} {systemStatus.settings.delivery.currency}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <h4 className="font-semibold">Business Hours</h4>
                          <p className="text-sm text-gray-600">
                            Weekdays: {systemStatus.settings.business.hours.weekdays}
                          </p>
                          <p className="text-sm text-gray-600">
                            Weekend: {systemStatus.settings.business.hours.weekend}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="text-center text-gray-500 py-4">
                        Settings unavailable
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
