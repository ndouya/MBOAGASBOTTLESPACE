declare global {
  var socketHelpers: {
    emitOrderUpdate: (orderId: string, status: string, message?: string) => void;
    emitDeliveryUpdate: (orderId: string, deliveryStatus: string, location?: { latitude: number; longitude: number }) => void;
    emitNewOrderNotification: (supplierId: string, orderId: string, orderNumber: string) => void;
  } | undefined;
}

export {};
