'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { 
  Truck, 
  MapPin, 
  Clock, 
  CheckCircle, 
  Phone,
  Navigation,
  Package,
  Users,
  TrendingUp,
  AlertCircle,
  Route
} from 'lucide-react'

export default function DeliveryDashboard() {
  const [activeTab, setActiveTab] = useState('deliveries')

  const deliveries = [
    {
      id: 'DEL-001',
      orderId: 'ORD-001',
      customer: 'John Client',
      address: '123 Rue de la Paix, Douala',
      phone: '+237 123 456 789',
      items: '1x 6kg Full Bottle',
      status: 'Assigned',
      time: '10:30 AM',
      distance: '2.5 km'
    },
    {
      id: 'DEL-002',
      orderId: 'ORD-002',
      customer: 'Jane Customer',
      address: '456 Avenue des Champs, Yaoundé',
      phone: '+237 987 654 321',
      items: '1x 13kg Full Bottle',
      status: 'In Transit',
      time: '11:45 AM',
      distance: '5.8 km'
    },
    {
      id: 'DEL-003',
      orderId: 'ORD-003',
      customer: 'Bob User',
      address: '789 Boulevard du 20 Mai, Douala',
      phone: '+237 555 555 555',
      items: '1x 35kg Full Bottle',
      status: 'Delivered',
      time: '09:15 AM',
      distance: '3.2 km'
    }
  ]

  const stats = [
    { label: 'Today\'s Deliveries', value: '8', icon: <Truck className="h-5 w-5" />, change: '+2' },
    { label: 'Completed', value: '5', icon: <CheckCircle className="h-5 w-5" />, change: '+1' },
    { label: 'Pending', value: '3', icon: <Clock className="h-5 w-5" />, change: '+1' },
    { label: 'Distance Covered', value: '24.5 km', icon: <Route className="h-5 w-5" />, change: '+8.2 km' }
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Assigned': return 'bg-yellow-100 text-yellow-800'
      case 'In Transit': return 'bg-blue-100 text-blue-800'
      case 'Delivered': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Assigned': return <Clock className="h-4 w-4" />
      case 'In Transit': return <Truck className="h-4 w-4" />
      case 'Delivered': return <CheckCircle className="h-4 w-4" />
      default: return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
                <Truck className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Mboagasbottlespace Delivery</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm">
                <Phone className="h-4 w-4 mr-2" />
                Emergency
              </Button>
              <Button variant="ghost" size="sm">
                Settings
              </Button>
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                  <Users className="h-4 w-4 text-gray-600" />
                </div>
                <span className="font-medium">Delivery Agent</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Delivery Dashboard 🚚
          </h2>
          <p className="text-gray-600">
            Manage your deliveries and routes efficiently
          </p>
        </div>

        {/* Stats Cards */}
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
                  <div className="text-orange-600">
                    {stat.icon}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="deliveries">Deliveries</TabsTrigger>
            <TabsTrigger value="map">Map View</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
          </TabsList>

          <TabsContent value="deliveries" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-semibold">Today's Deliveries</h3>
              <Button>
                <Navigation className="h-4 w-4 mr-2" />
                Start Route
              </Button>
            </div>
            
            <div className="grid gap-4">
              {deliveries.map((delivery) => (
                <Card key={delivery.id}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h4 className="font-medium">{delivery.id}</h4>
                          <Badge className={getStatusColor(delivery.status)}>
                            {getStatusIcon(delivery.status)}
                            <span className="ml-1">{delivery.status}</span>
                          </Badge>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-gray-900">{delivery.customer}</p>
                          <p className="text-sm text-gray-600 flex items-center">
                            <MapPin className="h-4 w-4 mr-1" />
                            {delivery.address}
                          </p>
                          <p className="text-sm text-gray-600 flex items-center">
                            <Phone className="h-4 w-4 mr-1" />
                            {delivery.phone}
                          </p>
                          <p className="text-sm text-gray-600 flex items-center">
                            <Package className="h-4 w-4 mr-1" />
                            {delivery.items}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-600 mb-2">
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            {delivery.time}
                          </div>
                          <div className="flex items-center mt-1">
                            <Route className="h-4 w-4 mr-1" />
                            {delivery.distance}
                          </div>
                        </div>
                        <div className="flex flex-col space-y-2">
                          {delivery.status === 'Assigned' && (
                            <Button size="sm">Start Delivery</Button>
                          )}
                          {delivery.status === 'In Transit' && (
                            <Button size="sm">Mark Delivered</Button>
                          )}
                          {delivery.status === 'Delivered' && (
                            <Badge className="bg-green-100 text-green-800">
                              Completed
                            </Badge>
                          )}
                          <Button variant="outline" size="sm">
                            <Navigation className="h-4 w-4 mr-1" />
                            Navigate
                          </Button>
                          <Button variant="outline" size="sm">
                            <Phone className="h-4 w-4 mr-1" />
                            Call
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="map" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="h-5 w-5 mr-2" />
                  Delivery Route Map
                </CardTitle>
                <CardDescription>
                  View your delivery route and optimize your path
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-16">
                  <MapPin className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-gray-900 mb-2">Interactive Map</h4>
                  <p className="text-gray-600 mb-4">Map integration would be displayed here</p>
                  <p className="text-sm text-gray-500">Showing 3 delivery points in Douala</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-semibold">Delivery History</h3>
              <Button variant="outline">Export History</Button>
            </div>
            
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">DEL-003</h4>
                      <p className="text-sm text-gray-600">Bob User • 789 Boulevard du 20 Mai</p>
                      <p className="text-xs text-gray-500">Today, 09:15 AM • 3.2 km</p>
                    </div>
                    <div className="text-right">
                      <Badge className="bg-green-100 text-green-800">Delivered</Badge>
                      <p className="text-sm text-gray-600 mt-1">35 min</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">DEL-002</h4>
                      <p className="text-sm text-gray-600">Alice Customer • 321 Rue Commerce</p>
                      <p className="text-xs text-gray-500">Yesterday, 02:30 PM • 4.1 km</p>
                    </div>
                    <div className="text-right">
                      <Badge className="bg-green-100 text-green-800">Delivered</Badge>
                      <p className="text-sm text-gray-600 mt-1">28 min</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <TrendingUp className="h-5 w-5 mr-2" />
                    Performance Metrics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Average Delivery Time</span>
                      <span className="font-medium">32 minutes</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Success Rate</span>
                      <span className="font-medium">98.5%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Customer Rating</span>
                      <span className="font-medium">4.8/5.0</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Daily Average</span>
                      <span className="font-medium">7.2 deliveries</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2" />
                    Today's Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <Truck className="h-12 w-12 text-orange-600 mx-auto mb-4" />
                    <h4 className="text-lg font-medium text-gray-900 mb-2">Great Job!</h4>
                    <p className="text-gray-600">You're ahead of schedule today</p>
                    <p className="text-sm text-green-600 mt-2">2 deliveries completed ahead of time</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}