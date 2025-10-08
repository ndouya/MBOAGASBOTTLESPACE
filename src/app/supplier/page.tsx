'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import InventoryManager from '@/components/supplier/InventoryManager'
import { 
  Package, 
  Truck, 
  TrendingUp, 
  Users, 
  ShoppingCart,
  AlertTriangle,
  CheckCircle,
  Clock,
  Settings,
  Bell,
  Warehouse,
  BarChart3
} from 'lucide-react'

export default function SupplierDashboard() {
  const [activeTab, setActiveTab] = useState('inventory')
  
  // Demo supplier ID - in production this would come from authentication
  const supplierId = 'demo-supplier-001'
  const brandId = 'demo-brand-001' // Optional brand filter

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Package className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Mboagasbottlespace Supplier</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm">
                <Truck className="h-4 w-4 mr-2" />
                Deliveries
              </Button>
              <Button variant="ghost" size="sm">
                Settings
              </Button>
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <Users className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <div className="text-sm font-medium">TRADEX Supplier</div>
                  <div className="text-xs text-gray-500">supplier@mboagas.cm</div>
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
            Supplier Dashboard 🏢
          </h2>
          <p className="text-gray-600">
            Manage your inventory, orders, and deliveries
          </p>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="inventory" className="flex items-center space-x-2">
              <Warehouse className="h-4 w-4" />
              <span>Inventory</span>
            </TabsTrigger>
            <TabsTrigger value="orders" className="flex items-center space-x-2">
              <ShoppingCart className="h-4 w-4" />
              <span>Orders</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center space-x-2">
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="space-y-6">
            <InventoryManager 
              supplierId={supplierId}
              brandId={brandId}
            />
          </TabsContent>

          <TabsContent value="orders" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Orders</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h3 className="font-semibold">Order #MBG-001</h3>
                      <p className="text-sm text-gray-600">2x TRADEX 12kg Gas Bottle</p>
                    </div>
                    <div className="text-right">
                      <Badge className="bg-yellow-500">Pending</Badge>
                      <p className="text-sm text-gray-600 mt-1">46,000 FCFA</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h3 className="font-semibold">Order #MBG-002</h3>
                      <p className="text-sm text-gray-600">1x TRADEX 38kg Gas Bottle</p>
                    </div>
                    <div className="text-right">
                      <Badge className="bg-green-500">Confirmed</Badge>
                      <p className="text-sm text-gray-600 mt-1">68,500 FCFA</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid md:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Monthly Sales</p>
                      <p className="text-2xl font-bold">2,450,000 FCFA</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Orders This Month</p>
                      <p className="text-2xl font-bold">127</p>
                    </div>
                    <ShoppingCart className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
                      <p className="text-2xl font-bold text-orange-600">8</p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-orange-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Supplier Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Company Information</h3>
                  <p className="text-sm text-gray-600">TRADEX Distribution Douala</p>
                  <p className="text-sm text-gray-600">Zone Industrielle Bonaberi, Douala</p>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Brand Association</h3>
                  <Badge variant="outline">TRADEX</Badge>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Contact Information</h3>
                  <p className="text-sm text-gray-600">+237 3 33 42 15 67</p>
                  <p className="text-sm text-gray-600">supplier@mboagas.cm</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
