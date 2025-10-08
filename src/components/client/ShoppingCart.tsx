'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { 
  ShoppingCart as CartIcon, 
  Plus, 
  Minus, 
  Trash2, 
  MapPin,
  CreditCard,
  Truck,
  CheckCircle
} from 'lucide-react'

interface Brand {
  id: string
  name: string
  logo?: string
}

interface Product {
  id: string
  brandId: string
  name: string
  size: number
  priceFull: number
  priceEmpty: number
  description?: string
  image?: string
  brand: Brand
}

interface CartItem {
  product: Product
  quantity: number
  isExchange: boolean
  unitPrice: number
  totalPrice: number
}

interface ShoppingCartProps {
  isOpen: boolean
  onClose: () => void
}

export default function ShoppingCart({ isOpen, onClose }: ShoppingCartProps) {
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [orderPlaced, setOrderPlaced] = useState(false)

  // Load cart from localStorage on component mount
  useEffect(() => {
    const savedCart = localStorage.getItem('mboagas_cart')
    if (savedCart) {
      setCartItems(JSON.parse(savedCart))
    }
  }, [])

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('mboagas_cart', JSON.stringify(cartItems))
  }, [cartItems])

  const updateQuantity = (productId: string, isExchange: boolean, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId, isExchange)
      return
    }

    setCartItems(prev => prev.map(item => {
      if (item.product.id === productId && item.isExchange === isExchange) {
        const unitPrice = isExchange ? item.product.priceEmpty : item.product.priceFull
        return {
          ...item,
          quantity: newQuantity,
          totalPrice: unitPrice * newQuantity
        }
      }
      return item
    }))
  }

  const removeFromCart = (productId: string, isExchange: boolean) => {
    setCartItems(prev => prev.filter(item => 
      !(item.product.id === productId && item.isExchange === isExchange)
    ))
  }

  const clearCart = () => {
    setCartItems([])
    localStorage.removeItem('mboagas_cart')
  }

  const getSubtotal = () => {
    return cartItems.reduce((sum, item) => sum + item.totalPrice, 0)
  }

  const getDeliveryFee = () => {
    const subtotal = getSubtotal()
    if (subtotal >= 50000) return 0 // Free delivery for orders over 50,000 FCFA
    return 2500 // Standard delivery fee
  }

  const getTotal = () => {
    return getSubtotal() + getDeliveryFee()
  }

  const handleCheckout = async () => {
    if (cartItems.length === 0 || !deliveryAddress.trim()) return

    setIsCheckingOut(true)
    
    try {
      const orderData = {
        items: cartItems.map(item => ({
          productId: item.product.id,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          isExchange: item.isExchange
        })),
        deliveryAddress: deliveryAddress.trim(),
        notes: notes.trim(),
        totalAmount: getSubtotal(),
        deliveryFee: getDeliveryFee()
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      })

      if (response.ok) {
        setOrderPlaced(true)
        clearCart()
        setTimeout(() => {
          setOrderPlaced(false)
          onClose()
        }, 3000)
      } else {
        throw new Error('Failed to place order')
      }
    } catch (error) {
      console.error('Checkout error:', error)
      alert('Failed to place order. Please try again.')
    } finally {
      setIsCheckingOut(false)
    }
  }

  if (!isOpen) return null

  if (orderPlaced) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="p-8 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-green-600 mb-2">Order Placed!</h2>
            <p className="text-gray-600 mb-4">
              Your order has been successfully placed. You will receive a confirmation shortly.
            </p>
            <p className="text-sm text-gray-500">
              Redirecting to catalog...
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <CartIcon className="h-6 w-6" />
            <span>Shopping Cart ({cartItems.length} items)</span>
          </CardTitle>
          <Button variant="ghost" onClick={onClose}>×</Button>
        </CardHeader>

        <CardContent className="overflow-y-auto max-h-[70vh]">
          {cartItems.length === 0 ? (
            <div className="text-center py-8">
              <CartIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Your cart is empty</p>
              <Button onClick={onClose} className="mt-4">Continue Shopping</Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Cart Items */}
              <div className="space-y-4">
                {cartItems.map((item, index) => (
                  <div key={`${item.product.id}-${item.isExchange}`} className="flex items-center space-x-4 p-4 border rounded-lg">
                    {item.product.image && (
                      <img 
                        src={item.product.image} 
                        alt={item.product.name}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                    )}
                    
                    <div className="flex-1">
                      <h3 className="font-semibold">{item.product.name}</h3>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge variant="outline">{item.product.brand.name}</Badge>
                        <Badge className={item.isExchange ? 'bg-blue-500' : 'bg-green-500'}>
                          {item.isExchange ? 'Exchange' : 'Full Bottle'}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {item.unitPrice.toLocaleString()} FCFA each
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateQuantity(item.product.id, item.isExchange, item.quantity - 1)}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="font-bold w-8 text-center">{item.quantity}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateQuantity(item.product.id, item.isExchange, item.quantity + 1)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="text-right">
                      <p className="font-bold">{item.totalPrice.toLocaleString()} FCFA</p>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeFromCart(item.product.id, item.isExchange)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Address */}
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center space-x-2">
                  <MapPin className="h-5 w-5" />
                  <span>Delivery Address</span>
                </h3>
                <Textarea
                  placeholder="Enter your complete delivery address..."
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>

              {/* Order Notes */}
              <div className="space-y-4">
                <h3 className="font-semibold">Order Notes (Optional)</h3>
                <Textarea
                  placeholder="Any special instructions for delivery..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-[60px]"
                />
              </div>

              {/* Order Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <CreditCard className="h-5 w-5" />
                    <span>Order Summary</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{getSubtotal().toLocaleString()} FCFA</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="flex items-center space-x-1">
                      <Truck className="h-4 w-4" />
                      <span>Delivery Fee:</span>
                    </span>
                    <span>
                      {getDeliveryFee() === 0 ? (
                        <Badge className="bg-green-500">FREE</Badge>
                      ) : (
                        `${getDeliveryFee().toLocaleString()} FCFA`
                      )}
                    </span>
                  </div>
                  {getDeliveryFee() === 0 && (
                    <p className="text-xs text-green-600">
                      🎉 Free delivery for orders over 50,000 FCFA!
                    </p>
                  )}
                  <hr />
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total:</span>
                    <span>{getTotal().toLocaleString()} FCFA</span>
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex space-x-4">
                <Button 
                  variant="outline" 
                  onClick={clearCart}
                  className="flex-1"
                >
                  Clear Cart
                </Button>
                <Button 
                  onClick={handleCheckout}
                  disabled={!deliveryAddress.trim() || isCheckingOut}
                  className="flex-1"
                >
                  {isCheckingOut ? 'Placing Order...' : `Place Order (${getTotal().toLocaleString()} FCFA)`}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
