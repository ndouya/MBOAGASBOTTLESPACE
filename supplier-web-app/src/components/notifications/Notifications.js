import React, { useState } from 'react';
import { 
  Bell, 
  AlertTriangle, 
  Info, 
  CheckCircle, 
  X, 
  Search,
  Filter,
  MoreVertical,
  Clock,
  Package,
  ShoppingCart,
  DollarSign
} from 'lucide-react';

const Notifications = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Mock notifications data
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: 'restock_request',
      title: 'Restock Request - Ola Gaz 6kg',
      message: 'Please restock 100 units of Ola Gaz 6kg bottles. Current stock is critically low (15 units remaining).',
      adminName: 'Lagos Central Admin',
      adminId: 'ADM-001',
      timestamp: '2024-01-15T10:30:00Z',
      status: 'unread',
      priority: 'high',
      actionRequired: true,
      relatedProduct: 'Ola Gaz 6kg'
    },
    {
      id: 2,
      type: 'order_update',
      title: 'Order Confirmation Required',
      message: 'New purchase order PO-2024-001 requires your confirmation. Total amount: ₦460,000',
      adminName: 'Lagos Central Admin',
      adminId: 'ADM-001',
      timestamp: '2024-01-15T09:15:00Z',
      status: 'unread',
      priority: 'medium',
      actionRequired: true,
      relatedOrder: 'PO-2024-001'
    },
    {
      id: 3,
      type: 'payment_notification',
      title: 'Payment Processed',
      message: 'Payment of ₦667,500 for order PO-2024-003 has been processed successfully.',
      adminName: 'Lagos Central Admin',
      adminId: 'ADM-001',
      timestamp: '2024-01-14T16:45:00Z',
      status: 'read',
      priority: 'low',
      actionRequired: false,
      relatedOrder: 'PO-2024-003'
    },
    {
      id: 4,
      type: 'system_alert',
      title: 'System Maintenance Scheduled',
      message: 'System maintenance is scheduled for January 20, 2024 from 2:00 AM to 4:00 AM. Please plan accordingly.',
      adminName: 'System Administrator',
      adminId: 'SYS-001',
      timestamp: '2024-01-14T14:20:00Z',
      status: 'read',
      priority: 'medium',
      actionRequired: false
    },
    {
      id: 5,
      type: 'restock_request',
      title: 'Low Stock Alert - Star Gaz 35kg',
      message: 'Star Gaz 35kg stock is running low (8 units remaining). Minimum threshold is 20 units.',
      adminName: 'Abuja North Admin',
      adminId: 'ADM-002',
      timestamp: '2024-01-14T11:30:00Z',
      status: 'read',
      priority: 'high',
      actionRequired: true,
      relatedProduct: 'Star Gaz 35kg'
    },
    {
      id: 6,
      type: 'order_update',
      title: 'Order Delivered Successfully',
      message: 'Order PO-2024-003 has been delivered successfully to Lagos Central location.',
      adminName: 'Lagos Central Admin',
      adminId: 'ADM-001',
      timestamp: '2024-01-13T15:00:00Z',
      status: 'read',
      priority: 'low',
      actionRequired: false,
      relatedOrder: 'PO-2024-003'
    }
  ]);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'restock_request': return <Package className="h-5 w-5" />;
      case 'order_update': return <ShoppingCart className="h-5 w-5" />;
      case 'payment_notification': return <DollarSign className="h-5 w-5" />;
      case 'system_alert': return <Info className="h-5 w-5" />;
      default: return <Bell className="h-5 w-5" />;
    }
  };

  const getNotificationColor = (type, priority) => {
    if (priority === 'high') return 'bg-red-100 text-red-600';
    if (priority === 'medium') return 'bg-yellow-100 text-yellow-600';
    switch (type) {
      case 'restock_request': return 'bg-orange-100 text-orange-600';
      case 'order_update': return 'bg-blue-100 text-blue-600';
      case 'payment_notification': return 'bg-green-100 text-green-600';
      case 'system_alert': return 'bg-purple-100 text-purple-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  const markAsRead = (notificationId) => {
    setNotifications(notifications.map(notif => 
      notif.id === notificationId ? { ...notif, status: 'read' } : notif
    ));
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(notif => ({ ...notif, status: 'read' })));
  };

  const deleteNotification = (notificationId) => {
    setNotifications(notifications.filter(notif => notif.id !== notificationId));
  };

  const filteredNotifications = notifications.filter(notif => {
    const matchesSearch = notif.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         notif.message.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || notif.type === filterType;
    const matchesStatus = filterStatus === 'all' || notif.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const notificationStats = {
    total: notifications.length,
    unread: notifications.filter(n => n.status === 'unread').length,
    actionRequired: notifications.filter(n => n.actionRequired && n.status === 'unread').length,
    high: notifications.filter(n => n.priority === 'high' && n.status === 'unread').length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-600">Stay updated with alerts and messages from admin</p>
        </div>
        <button
          onClick={markAllAsRead}
          className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <CheckCircle className="h-4 w-4 mr-2" />
          Mark All Read
        </button>
      </div>

      {/* Notification Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900">{notificationStats.total}</p>
            </div>
            <Bell className="h-8 w-8 text-blue-500" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Unread</p>
              <p className="text-2xl font-bold text-blue-600">{notificationStats.unread}</p>
            </div>
            <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-bold">{notificationStats.unread}</span>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Action Required</p>
              <p className="text-2xl font-bold text-orange-600">{notificationStats.actionRequired}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-orange-500" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">High Priority</p>
              <p className="text-2xl font-bold text-red-600">{notificationStats.high}</p>
            </div>
            <div className="h-8 w-8 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search notifications..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">All Types</option>
                <option value="restock_request">Restock Requests</option>
                <option value="order_update">Order Updates</option>
                <option value="payment_notification">Payments</option>
                <option value="system_alert">System Alerts</option>
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">All Status</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
              </select>
            </div>
          </div>
          <div className="text-sm text-gray-600">
            Showing {filteredNotifications.length} of {notifications.length} notifications
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="divide-y divide-gray-200">
          {filteredNotifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No notifications found</p>
            </div>
          ) : (
            filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-6 hover:bg-gray-50 transition-colors ${
                  notification.status === 'unread' ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4 flex-1">
                    <div className={`p-2 rounded-full ${getNotificationColor(notification.type, notification.priority)}`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className={`text-sm font-medium ${
                          notification.status === 'unread' ? 'text-gray-900' : 'text-gray-700'
                        }`}>
                          {notification.title}
                        </h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(notification.priority)}`}>
                          {notification.priority}
                        </span>
                        {notification.actionRequired && (
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-800">
                            Action Required
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{notification.message}</p>
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <span className="flex items-center">
                          <Clock className="h-3 w-3 mr-1" />
                          {formatTimestamp(notification.timestamp)}
                        </span>
                        <span>From: {notification.adminName}</span>
                        {notification.relatedOrder && (
                          <span>Order: {notification.relatedOrder}</span>
                        )}
                        {notification.relatedProduct && (
                          <span>Product: {notification.relatedProduct}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    {notification.status === 'unread' && (
                      <button
                        onClick={() => markAsRead(notification.id)}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        Mark Read
                      </button>
                    )}
                    <button
                      onClick={() => deleteNotification(notification.id)}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button className="text-gray-400 hover:text-gray-600">
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Action Buttons for notifications requiring action */}
                {notification.actionRequired && notification.status === 'unread' && (
                  <div className="mt-4 flex space-x-3">
                    {notification.type === 'restock_request' && (
                      <>
                        <button className="px-4 py-2 bg-primary-600 text-white text-sm rounded-md hover:bg-primary-700 transition-colors">
                          Update Stock
                        </button>
                        <button className="px-4 py-2 bg-gray-300 text-gray-700 text-sm rounded-md hover:bg-gray-400 transition-colors">
                          Contact Admin
                        </button>
                      </>
                    )}
                    {notification.type === 'order_update' && (
                      <>
                        <button className="px-4 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors">
                          View Order
                        </button>
                        <button className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors">
                          Confirm Order
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Notifications;
