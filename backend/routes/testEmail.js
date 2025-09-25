const express = require('express');
const router = express.Router();
const emailService = require('../services/emailService');

// Test email configuration
router.post('/test-email', async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email address is required'
            });
        }

        // Test connection first
        const connectionTest = await emailService.testConnection();
        if (!connectionTest.success) {
            return res.status(500).json({
                success: false,
                message: 'Email service connection failed',
                error: connectionTest.error
            });
        }

        // Send test email
        const testEmailResult = await emailService.sendWelcomeEmail(email, 'Test User');
        
        if (testEmailResult.success) {
            res.json({
                success: true,
                message: 'Test email sent successfully!',
                messageId: testEmailResult.messageId
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to send test email',
                error: testEmailResult.error
            });
        }
    } catch (error) {
        console.error('Test email error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// Test connection only
router.get('/test-connection', async (req, res) => {
    try {
        const result = await emailService.testConnection();
        res.json(result);
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;
