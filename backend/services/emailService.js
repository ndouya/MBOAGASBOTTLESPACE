const nodemailer = require('nodemailer');

class EmailService {
    constructor() {
        this.transporter = nodemailer.createTransporter({
            host: process.env.EMAIL_HOST,
            port: parseInt(process.env.EMAIL_PORT),
            secure: false, // true for 465, false for other ports
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
    }

    async sendOrderConfirmation(customerEmail, orderDetails) {
        const mailOptions = {
            from: `"MboaGasBottleSpace" <${process.env.EMAIL_USER}>`,
            to: customerEmail,
            subject: `Order Confirmation #${orderDetails.orderId}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2c5aa0;">Order Confirmed! 🎉</h2>
                    <p>Dear ${orderDetails.customerName},</p>
                    <p>Your order has been successfully placed and confirmed.</p>
                    
                    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3>Order Details:</h3>
                        <p><strong>Order ID:</strong> #${orderDetails.orderId}</p>
                        <p><strong>Total Amount:</strong> ${orderDetails.totalAmount} FCFA</p>
                        <p><strong>Delivery Address:</strong> ${orderDetails.deliveryAddress}</p>
                        <p><strong>Estimated Delivery:</strong> ${orderDetails.estimatedDelivery}</p>
                    </div>
                    
                    <p>We'll send you updates as your order progresses.</p>
                    <p>Thank you for choosing MboaGasBottleSpace!</p>
                </div>
            `
        };

        try {
            const info = await this.transporter.sendMail(mailOptions);
            console.log('Order confirmation email sent:', info.messageId);
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error('Error sending order confirmation email:', error);
            return { success: false, error: error.message };
        }
    }

    async sendOrderStatusUpdate(customerEmail, statusUpdate) {
        const mailOptions = {
            from: `"MboaGasBottleSpace" <${process.env.EMAIL_USER}>`,
            to: customerEmail,
            subject: `Order Update #${statusUpdate.orderId}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2c5aa0;">Order Status Update 📦</h2>
                    <p>Dear ${statusUpdate.customerName},</p>
                    <p>Your order status has been updated:</p>
                    
                    <div style="background-color: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28a745;">
                        <h3>Order #${statusUpdate.orderId}</h3>
                        <p><strong>Status:</strong> ${statusUpdate.status}</p>
                        <p><strong>Update:</strong> ${statusUpdate.message}</p>
                        ${statusUpdate.trackingInfo ? `<p><strong>Tracking:</strong> ${statusUpdate.trackingInfo}</p>` : ''}
                    </div>
                    
                    <p>Thank you for your patience!</p>
                </div>
            `
        };

        try {
            const info = await this.transporter.sendMail(mailOptions);
            console.log('Status update email sent:', info.messageId);
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error('Error sending status update email:', error);
            return { success: false, error: error.message };
        }
    }

    async sendPasswordReset(userEmail, resetToken) {
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
        
        const mailOptions = {
            from: `"MboaGasBottleSpace" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: 'Password Reset Request',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2c5aa0;">Password Reset Request 🔐</h2>
                    <p>You requested a password reset for your MboaGasBottleSpace account.</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${resetUrl}" 
                           style="background-color: #2c5aa0; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                            Reset Password
                        </a>
                    </div>
                    
                    <p><small>This link will expire in 1 hour. If you didn't request this, please ignore this email.</small></p>
                </div>
            `
        };

        try {
            const info = await this.transporter.sendMail(mailOptions);
            console.log('Password reset email sent:', info.messageId);
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error('Error sending password reset email:', error);
            return { success: false, error: error.message };
        }
    }

    async sendWelcomeEmail(userEmail, userName) {
        const mailOptions = {
            from: `"MboaGasBottleSpace" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: 'Welcome to MboaGasBottleSpace! 🎉',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2c5aa0;">Welcome to MboaGasBottleSpace! 🎉</h2>
                    <p>Dear ${userName},</p>
                    <p>Welcome to MboaGasBottleSpace - your reliable gas delivery platform!</p>
                    
                    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3>What you can do:</h3>
                        <ul>
                            <li>🚚 Order gas bottles for delivery</li>
                            <li>📍 Track your deliveries in real-time</li>
                            <li>💬 Chat with delivery agents</li>
                            <li>💳 Secure online payments</li>
                        </ul>
                    </div>
                    
                    <p>Start exploring and place your first order today!</p>
                    <p>Best regards,<br>The MboaGasBottleSpace Team</p>
                </div>
            `
        };

        try {
            const info = await this.transporter.sendMail(mailOptions);
            console.log('Welcome email sent:', info.messageId);
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error('Error sending welcome email:', error);
            return { success: false, error: error.message };
        }
    }

    async testConnection() {
        try {
            await this.transporter.verify();
            console.log('Email service connection successful!');
            return { success: true, message: 'Email service is ready' };
        } catch (error) {
            console.error('Email service connection failed:', error);
            return { success: false, error: error.message };
        }
    }
}

module.exports = new EmailService();
