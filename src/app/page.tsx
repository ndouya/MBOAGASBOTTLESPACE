'use client'

import { useState } from 'react'
import { LoginModal } from '@/components/auth/LoginModal'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  ShoppingCart, 
  Package, 
  Users, 
  Truck, 
  Phone, 
  MapPin, 
  Clock,
  CheckCircle,
  Star,
  ArrowRight
} from 'lucide-react'

export default function HomePage() {
  const [selectedRole, setSelectedRole] = useState('client')
  const [showLoginModal, setShowLoginModal] = useState(false)

  const products = [
    { size: '6kg', fullPrice: '13,500', emptyPrice: '3,500', popular: true },
    { size: '13kg', fullPrice: '24,500', emptyPrice: '6,500', popular: false },
    { size: '35kg', fullPrice: '63,500', emptyPrice: '19,700', popular: false }
  ]

  const features = [
    {
      icon: <Truck className="h-8 w-8 text-blue-600" />,
      title: 'Fast Delivery',
      description: 'Quick delivery to your location in Cameroon'
    },
    {
      icon: <Package className="h-8 w-8 text-green-600" />,
      title: 'Quality Gas',
      description: 'Certified gas bottles with safety guarantee'
    },
    {
      icon: <Phone className="h-8 w-8 text-purple-600" />,
      title: '24/7 Support',
      description: 'Customer support available round the clock'
    },
    {
      icon: <CheckCircle className="h-8 w-8 text-orange-600" />,
      title: 'Easy Exchange',
      description: 'Simple empty bottle exchange process'
    }
  ]

  const stats = [
    { label: 'Happy Customers', value: '10,000+' },
    { label: 'Deliveries', value: '50,000+' },
    { label: 'Cities Covered', value: '15+' },
    { label: 'Years in Service', value: '5+' }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Package className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Mboagasbottlespace</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost">About</Button>
              <Button variant="ghost">Contact</Button>
              <Button onClick={() => setShowLoginModal(true)}>Login</Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <Badge className="mb-4 bg-green-100 text-green-800">
            🇨🇲 Serving All Cameroon
          </Badge>
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Gas Bottle Delivery<br />
            <span className="text-blue-600">Made Simple</span>
          </h2>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Order full gas bottles or exchange empty ones. Fast, reliable delivery across Cameroon.
          </p>
          
          {/* Role Selection */}
          <div className="flex justify-center mb-8">
            <Tabs value={selectedRole} onValueChange={setSelectedRole} className="w-full max-w-md">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="client" className="text-xs">Client</TabsTrigger>
                <TabsTrigger value="supplier" className="text-xs">Supplier</TabsTrigger>
                <TabsTrigger value="admin" className="text-xs">Admin</TabsTrigger>
                <TabsTrigger value="delivery" className="text-xs">Delivery</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-3">
            Get Started as {selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          
          <div className="mt-4 flex justify-center space-x-4">
            {selectedRole === 'client' && (
              <Button variant="outline" size="lg" asChild>
                <a href="/client">Go to Client Dashboard</a>
              </Button>
            )}
            {selectedRole === 'supplier' && (
              <Button variant="outline" size="lg" asChild>
                <a href="/supplier">Go to Supplier Dashboard</a>
              </Button>
            )}
            {selectedRole === 'admin' && (
              <Button variant="outline" size="lg" asChild>
                <a href="/admin">Go to Admin Dashboard</a>
              </Button>
            )}
            {selectedRole === 'delivery' && (
              <Button variant="outline" size="lg" asChild>
                <a href="/delivery">Go to Delivery Dashboard</a>
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="py-16 px-4 bg-white">
        <div className="container mx-auto">
          <h3 className="text-3xl font-bold text-center mb-12">Our Gas Bottles</h3>
          <div className="grid md:grid-cols-3 gap-6">
            {products.map((product, index) => (
              <Card key={index} className="relative hover:shadow-lg transition-shadow">
                {product.popular && (
                  <Badge className="absolute -top-2 -right-2 bg-orange-500">
                    Most Popular
                  </Badge>
                )}
                <CardHeader className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Package className="h-8 w-8 text-blue-600" />
                  </div>
                  <CardTitle className="text-2xl">{product.size}</CardTitle>
                  <CardDescription>Gas Bottle</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Full Bottle:</span>
                      <span className="font-bold text-green-600">{product.fullPrice} FCFA</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Empty Exchange:</span>
                      <span className="font-bold text-blue-600">{product.emptyPrice} FCFA</span>
                    </div>
                  </div>
                  <Button className="w-full">Order Now</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto">
          <h3 className="text-3xl font-bold text-center mb-12">Why Choose Mboagasbottlespace?</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="text-center p-6 border-0 shadow-sm">
                <div className="flex justify-center mb-4">
                  {feature.icon}
                </div>
                <h4 className="text-lg font-semibold mb-2">{feature.title}</h4>
                <p className="text-gray-600 text-sm">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-4 bg-blue-600 text-white">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            {stats.map((stat, index) => (
              <div key={index}>
                <div className="text-4xl font-bold mb-2">{stat.value}</div>
                <div className="text-blue-100">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-white">
        <div className="container mx-auto text-center">
          <h3 className="text-3xl font-bold mb-4">Ready to Order?</h3>
          <p className="text-xl text-gray-600 mb-8">
            Join thousands of satisfied customers across Cameroon
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
              <ShoppingCart className="mr-2 h-5 w-5" />
              Order Gas Now
            </Button>
            <Button size="lg" variant="outline">
              <Phone className="mr-2 h-5 w-5" />
              Call Us: +237 123 456 789
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Package className="h-5 w-5 text-white" />
                </div>
                <h4 className="text-xl font-bold">Mboagasbottlespace</h4>
              </div>
              <p className="text-gray-400">Your trusted gas delivery partner across Cameroon.</p>
            </div>
            <div>
              <h5 className="font-semibold mb-4">Services</h5>
              <ul className="space-y-2 text-gray-400">
                <li>Gas Bottle Delivery</li>
                <li>Empty Bottle Exchange</li>
                <li>Emergency Delivery</li>
                <li>Corporate Services</li>
              </ul>
            </div>
            <div>
              <h5 className="font-semibold mb-4">Support</h5>
              <ul className="space-y-2 text-gray-400">
                <li>Contact Us</li>
                <li>FAQ</li>
                <li>Terms of Service</li>
                <li>Privacy Policy</li>
              </ul>
            </div>
            <div>
              <h5 className="font-semibold mb-4">Contact Info</h5>
              <ul className="space-y-2 text-gray-400">
                <li className="flex items-center">
                  <Phone className="h-4 w-4 mr-2" />
                  +237 123 456 789
                </li>
                <li className="flex items-center">
                  <MapPin className="h-4 w-4 mr-2" />
                  Douala, Cameroon
                </li>
                <li className="flex items-center">
                  <Clock className="h-4 w-4 mr-2" />
                  24/7 Service
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Mboagasbottlespace. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Login Modal */}
      <LoginModal 
        isOpen={showLoginModal} 
        onClose={() => setShowLoginModal(false)} 
      />
    </div>
  )
}