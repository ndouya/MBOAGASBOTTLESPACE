'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { 
  Package, 
  Plus, 
  Minus, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown,
  Edit,
  Save,
  X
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
  image?: string
  brand: Brand
}

interface SupplierProduct {
  id: string
  supplierId: string
  productId: string
  stock: number
  price?: number
  product: Product
}

interface InventoryManagerProps {
  supplierId: string
  brandId?: string
}

export default function InventoryManager({ supplierId, brandId }: InventoryManagerProps) {
  const [inventory, setInventory] = useState<SupplierProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [editingStock, setEditingStock] = useState<string | null>(null)
  const [editingPrice, setEditingPrice] = useState<string | null>(null)
  const [tempValues, setTempValues] = useState<{[key: string]: number}>({})

  useEffect(() => {
    fetchInventory()
  }, [supplierId, brandId])

  const fetchInventory = async () => {
    try {
      const params = new URLSearchParams({ supplierId })
      if (brandId) params.append('brandId', brandId)
      
      const response = await fetch(`/api/supplier/inventory?${params}`)
      const data = await response.json()
      setInventory(data)
    } catch (error) {
      console.error('Error fetching inventory:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateStock = async (supplierProductId: string, newStock: number) => {
    try {
      await fetch(`/api/supplier/inventory/${supplierProductId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: newStock })
      })
      
      setInventory(prev => prev.map(item => 
        item.id === supplierProductId 
          ? { ...item, stock: newStock }
          : item
      ))
    } catch (error) {
      console.error('Error updating stock:', error)
    }
  }

  const updatePrice = async (supplierProductId: string, newPrice: number) => {
    try {
      await fetch(`/api/supplier/inventory/${supplierProductId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: newPrice })
      })
      
      setInventory(prev => prev.map(item => 
        item.id === supplierProductId 
          ? { ...item, price: newPrice }
          : item
      ))
    } catch (error) {
      console.error('Error updating price:', error)
    }
  }

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { status: 'out', color: 'bg-red-500', text: 'Out of Stock' }
    if (stock <= 5) return { status: 'low', color: 'bg-orange-500', text: 'Low Stock' }
    if (stock <= 20) return { status: 'medium', color: 'bg-yellow-500', text: 'Medium Stock' }
    return { status: 'good', color: 'bg-green-500', text: 'Good Stock' }
  }

  const startEditing = (type: 'stock' | 'price', itemId: string, currentValue: number) => {
    if (type === 'stock') {
      setEditingStock(itemId)
    } else {
      setEditingPrice(itemId)
    }
    setTempValues({ ...tempValues, [itemId]: currentValue })
  }

  const saveEdit = async (type: 'stock' | 'price', itemId: string) => {
    const newValue = tempValues[itemId]
    if (newValue !== undefined) {
      if (type === 'stock') {
        await updateStock(itemId, newValue)
        setEditingStock(null)
      } else {
        await updatePrice(itemId, newValue)
        setEditingPrice(null)
      }
    }
  }

  const cancelEdit = (type: 'stock' | 'price') => {
    if (type === 'stock') {
      setEditingStock(null)
    } else {
      setEditingPrice(null)
    }
    setTempValues({})
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const lowStockItems = inventory.filter(item => item.stock <= 5)
  const outOfStockItems = inventory.filter(item => item.stock === 0)

  return (
    <div className="space-y-6">
      {/* Stock Overview */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Products</p>
                <p className="text-2xl font-bold">{inventory.length}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Out of Stock</p>
                <p className="text-2xl font-bold text-red-600">{outOfStockItems.length}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Low Stock</p>
                <p className="text-2xl font-bold text-orange-600">{lowStockItems.length}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Stock</p>
                <p className="text-2xl font-bold text-green-600">
                  {inventory.reduce((sum, item) => sum + item.stock, 0)}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Inventory List */}
      <Card>
        <CardHeader>
          <CardTitle>Inventory Management</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {inventory.map((item) => {
              const stockStatus = getStockStatus(item.stock)
              const isEditingStockForThis = editingStock === item.id
              const isEditingPriceForThis = editingPrice === item.id

              return (
                <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                  <div className="flex items-center space-x-4">
                    {item.product.image && (
                      <img 
                        src={item.product.image} 
                        alt={item.product.name}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                    )}
                    <div>
                      <h3 className="font-semibold">{item.product.name}</h3>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge variant="outline">{item.product.brand.name}</Badge>
                        <Badge className={stockStatus.color + ' text-white'}>
                          {stockStatus.text}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6">
                    {/* Stock Management */}
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600">Stock:</span>
                      {isEditingStockForThis ? (
                        <div className="flex items-center space-x-2">
                          <Input
                            type="number"
                            value={tempValues[item.id] || 0}
                            onChange={(e) => setTempValues({
                              ...tempValues,
                              [item.id]: parseInt(e.target.value) || 0
                            })}
                            className="w-20"
                          />
                          <Button
                            size="sm"
                            onClick={() => saveEdit('stock', item.id)}
                          >
                            <Save className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => cancelEdit('stock')}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateStock(item.id, Math.max(0, item.stock - 1))}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="font-bold w-8 text-center">{item.stock}</span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateStock(item.id, item.stock + 1)}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => startEditing('stock', item.id, item.stock)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Price Management */}
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600">Price:</span>
                      {isEditingPriceForThis ? (
                        <div className="flex items-center space-x-2">
                          <Input
                            type="number"
                            value={tempValues[item.id] || 0}
                            onChange={(e) => setTempValues({
                              ...tempValues,
                              [item.id]: parseInt(e.target.value) || 0
                            })}
                            className="w-24"
                          />
                          <Button
                            size="sm"
                            onClick={() => saveEdit('price', item.id)}
                          >
                            <Save className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => cancelEdit('price')}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <span className="font-bold">
                            {(item.price || item.product.priceFull).toLocaleString()} FCFA
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => startEditing('price', item.id, item.price || item.product.priceFull)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
