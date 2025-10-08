'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Package, 
  ShoppingCart,
  Truck,
  DollarSign,
  BarChart3,
  PieChart,
  Calendar
} from 'lucide-react'

interface AnalyticsData {
  totalRevenue: number
  totalOrders: number
  totalUsers: number
  totalProducts: number
  revenueGrowth: number
  orderGrowth: number
  topBrands: Array<{
    name: string
    revenue: number
    orders: number
    percentage: number
  }>
  monthlySales: Array<{
    month: string
    revenue: number
    orders: number
  }>
  ordersByStatus: Array<{
    status: string
    count: number
    percentage: number
  }>
}

export default function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('30d')

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    try {
      // For demo purposes, using mock data
      // In production, this would fetch from /api/admin/analytics
      const mockData: AnalyticsData = {
        totalRevenue: 12450000,
        totalOrders: 342,
        totalUsers: 1247,
        totalProducts: 16,
        revenueGrowth: 23.5,
        orderGrowth: 18.2,
        topBrands: [
          { name: 'TRADEX', revenue: 4200000, orders: 128, percentage: 33.7 },
          { name: 'TOTAL GAS', revenue: 3800000, orders: 95, percentage: 30.5 },
          { name: 'SCTM', revenue: 2650000, orders: 78, percentage: 21.3 },
          { name: 'BOCOM GAS', revenue: 1800000, orders: 41, percentage: 14.5 }
        ],
        monthlySales: [
          { month: 'Jan', revenue: 8200000, orders: 245 },
          { month: 'Feb', revenue: 9100000, orders: 267 },
          { month: 'Mar', revenue: 10500000, orders: 298 },
          { month: 'Apr', revenue: 11200000, orders: 315 },
          { month: 'May', revenue: 12450000, orders: 342 }
        ],
        ordersByStatus: [
          { status: 'DELIVERED', count: 256, percentage: 74.9 },
          { status: 'OUT_FOR_DELIVERY', count: 45, percentage: 13.2 },
          { status: 'PREPARING', count: 28, percentage: 8.2 },
          { status: 'PENDING', count: 13, percentage: 3.8 }
        ]
      }
      
      setAnalytics(mockData)
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-CM', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const getStatusColor = (status: string) => {
    const colors = {
      'DELIVERED': 'bg-green-500',
      'OUT_FOR_DELIVERY': 'bg-blue-500',
      'PREPARING': 'bg-yellow-500',
      'PENDING': 'bg-orange-500',
      'CANCELLED': 'bg-red-500'
    }
    return colors[status as keyof typeof colors] || 'bg-gray-500'
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!analytics) {
    return <div>No analytics data available</div>
  }

  return (
    <div className="space-y-6">
      {/* Time Range Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
        <div className="flex items-center space-x-2">
          <Calendar className="h-4 w-4 text-gray-500" />
          <select 
            value={timeRange} 
            onChange={(e) => setTimeRange(e.target.value)}
            className="border rounded px-3 py-1 text-sm"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold">{formatCurrency(analytics.totalRevenue)}</p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                  <span className="text-sm text-green-500">+{analytics.revenueGrowth}%</span>
                </div>
              </div>
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold">{analytics.totalOrders.toLocaleString()}</p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                  <span className="text-sm text-green-500">+{analytics.orderGrowth}%</span>
                </div>
              </div>
              <ShoppingCart className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-bold">{analytics.totalUsers.toLocaleString()}</p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="h-4 w-4 text-blue-500 mr-1" />
                  <span className="text-sm text-blue-500">+12.3%</span>
                </div>
              </div>
              <Users className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Products</p>
                <p className="text-2xl font-bold">{analytics.totalProducts}</p>
                <div className="flex items-center mt-2">
                  <Package className="h-4 w-4 text-gray-500 mr-1" />
                  <span className="text-sm text-gray-500">4 brands</span>
                </div>
              </div>
              <Package className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Top Brands */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Top Performing Brands</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.topBrands.map((brand, index) => (
                <div key={brand.name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${
                      index === 0 ? 'bg-blue-500' : 
                      index === 1 ? 'bg-green-500' : 
                      index === 2 ? 'bg-yellow-500' : 'bg-purple-500'
                    }`} />
                    <div>
                      <p className="font-medium">{brand.name}</p>
                      <p className="text-sm text-gray-600">{brand.orders} orders</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatCurrency(brand.revenue)}</p>
                    <p className="text-sm text-gray-600">{brand.percentage}%</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Order Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <PieChart className="h-5 w-5" />
              <span>Order Status Distribution</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.ordersByStatus.map((status) => (
                <div key={status.status} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${getStatusColor(status.status)}`} />
                    <span className="font-medium capitalize">
                      {status.status.toLowerCase().replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{status.count}</p>
                    <p className="text-sm text-gray-600">{status.percentage}%</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Sales Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5" />
            <span>Monthly Sales Trend</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 gap-4">
            {analytics.monthlySales.map((month, index) => (
              <div key={month.month} className="text-center">
                <div className="mb-2">
                  <div 
                    className="bg-blue-500 rounded-t mx-auto"
                    style={{
                      height: `${(month.revenue / Math.max(...analytics.monthlySales.map(m => m.revenue))) * 120}px`,
                      width: '40px'
                    }}
                  />
                  <div className="text-xs text-gray-500 mt-1">{month.month}</div>
                </div>
                <div className="text-sm">
                  <p className="font-bold">{formatCurrency(month.revenue)}</p>
                  <p className="text-gray-600">{month.orders} orders</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center space-x-4 p-3 bg-green-50 rounded-lg">
              <div className="w-2 h-2 bg-green-500 rounded-full" />
              <div className="flex-1">
                <p className="text-sm font-medium">New order placed - MBG-2025-001</p>
                <p className="text-xs text-gray-600">TRADEX 12kg Gas Bottle × 2 - 46,000 FCFA</p>
              </div>
              <span className="text-xs text-gray-500">2 min ago</span>
            </div>
            
            <div className="flex items-center space-x-4 p-3 bg-blue-50 rounded-lg">
              <div className="w-2 h-2 bg-blue-500 rounded-full" />
              <div className="flex-1">
                <p className="text-sm font-medium">Order delivered - MBG-2025-002</p>
                <p className="text-xs text-gray-600">SCTM 38kg Gas Bottle × 1 - 68,500 FCFA</p>
              </div>
              <span className="text-xs text-gray-500">15 min ago</span>
            </div>
            
            <div className="flex items-center space-x-4 p-3 bg-yellow-50 rounded-lg">
              <div className="w-2 h-2 bg-yellow-500 rounded-full" />
              <div className="flex-1">
                <p className="text-sm font-medium">Low stock alert</p>
                <p className="text-xs text-gray-600">BOCOM GAS 6kg - Only 3 units remaining</p>
              </div>
              <span className="text-xs text-gray-500">1 hour ago</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
