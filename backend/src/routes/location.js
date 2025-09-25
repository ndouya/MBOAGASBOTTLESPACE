const express = require('express');
const Joi = require('joi');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const locationService = require('../services/locationService');

const router = express.Router();

// Validation schemas
const geocodeSchema = Joi.object({
  address: Joi.string().required(),
  countryCode: Joi.string().length(2).optional().default('CM')
});

const reverseGeocodeSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required()
});

const updateLocationSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required()
});

const routeSchema = Joi.object({
  startLatitude: Joi.number().min(-90).max(90).required(),
  startLongitude: Joi.number().min(-180).max(180).required(),
  endLatitude: Joi.number().min(-90).max(90).required(),
  endLongitude: Joi.number().min(-180).max(180).required()
});

// Geocode address to coordinates
router.post('/geocode', authenticateToken, async (req, res, next) => {
  try {
    const { error, value } = geocodeSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { address, countryCode } = value;
    const result = await locationService.geocodeAddress(address, countryCode);

    res.json({
      success: true,
      message: 'Address geocoded successfully',
      data: result
    });

  } catch (error) {
    next(error);
  }
});

// Reverse geocode coordinates to address
router.post('/reverse-geocode', authenticateToken, async (req, res, next) => {
  try {
    const { error, value } = reverseGeocodeSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { latitude, longitude } = value;
    const result = await locationService.reverseGeocode(latitude, longitude);

    res.json({
      success: true,
      message: 'Coordinates reverse geocoded successfully',
      data: result
    });

  } catch (error) {
    next(error);
  }
});

// Update delivery agent location
router.post('/update-location', authenticateToken, authorizeRoles('DELIVERY_AGENT'), async (req, res, next) => {
  try {
    const { error, value } = updateLocationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { latitude, longitude } = value;
    const deliveryAgentId = req.user.deliveryAgent.id;

    // Update delivery agent location
    const updatedAgent = await prisma.deliveryAgent.update({
      where: { id: deliveryAgentId },
      data: {
        currentLatitude: latitude,
        currentLongitude: longitude,
        lastLocationUpdate: new Date()
      },
      include: {
        user: {
          select: {
            name: true,
            phoneNumber: true
          }
        }
      }
    });

    // Emit location update via socket if available
    const socketService = require('../services/socketService');
    if (socketService) {
      socketService.emitLocationUpdate(deliveryAgentId, {
        latitude,
        longitude,
        timestamp: new Date()
      });
    }

    res.json({
      success: true,
      message: 'Location updated successfully',
      data: {
        agentId: deliveryAgentId,
        latitude,
        longitude,
        timestamp: updatedAgent.lastLocationUpdate
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get route between two points
router.post('/route', authenticateToken, async (req, res, next) => {
  try {
    const { error, value } = routeSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { startLatitude, startLongitude, endLatitude, endLongitude } = value;
    const route = await locationService.getRoute(startLatitude, startLongitude, endLatitude, endLongitude);

    res.json({
      success: true,
      message: 'Route calculated successfully',
      data: route
    });

  } catch (error) {
    next(error);
  }
});

// Get nearby delivery agents
router.get('/nearby-agents', authenticateToken, authorizeRoles('ADMIN', 'CUSTOMER'), async (req, res, next) => {
  try {
    const { latitude, longitude, radius = 10 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    const radiusKm = parseFloat(radius);

    if (!locationService.validateCoordinates(lat, lon)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinates'
      });
    }

    // Get all active delivery agents with their current locations
    const agents = await prisma.deliveryAgent.findMany({
      where: {
        isActive: true,
        currentLatitude: { not: null },
        currentLongitude: { not: null }
      },
      include: {
        user: {
          select: {
            name: true,
            phoneNumber: true
          }
        }
      }
    });

    // Convert to format expected by location service
    const agentLocations = agents.map(agent => ({
      id: agent.id,
      latitude: agent.currentLatitude,
      longitude: agent.currentLongitude,
      name: agent.user.name,
      phoneNumber: agent.user.phoneNumber,
      isAvailable: agent.isAvailable,
      lastLocationUpdate: agent.lastLocationUpdate
    }));

    // Find nearby agents
    const nearbyAgents = locationService.getNearbyAgents(lat, lon, radiusKm, agentLocations);

    res.json({
      success: true,
      message: 'Nearby agents retrieved successfully',
      data: {
        center: { latitude: lat, longitude: lon },
        radius: radiusKm,
        agents: nearbyAgents
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get delivery agent's current location (for order tracking)
router.get('/agent/:agentId', authenticateToken, async (req, res, next) => {
  try {
    const { agentId } = req.params;

    const agent = await prisma.deliveryAgent.findUnique({
      where: { id: agentId },
      select: {
        id: true,
        currentLatitude: true,
        currentLongitude: true,
        lastLocationUpdate: true,
        isAvailable: true,
        user: {
          select: {
            name: true,
            phoneNumber: true
          }
        }
      }
    });

    if (!agent) {
      throw new AppError('Delivery agent not found', 404);
    }

    // Check if user has permission to view this agent's location
    let hasAccess = false;
    
    if (req.user.userType === 'ADMIN') {
      hasAccess = true;
    } else if (req.user.userType === 'DELIVERY_AGENT' && req.user.deliveryAgent.id === agentId) {
      hasAccess = true;
    } else if (req.user.userType === 'CUSTOMER') {
      // Check if customer has an active order with this agent
      const activeOrder = await prisma.order.findFirst({
        where: {
          customerId: req.user.customer.id,
          deliveryAgentId: agentId,
          orderStatus: {
            in: ['OUT_FOR_DELIVERY', 'PREPARING']
          }
        }
      });
      hasAccess = !!activeOrder;
    }

    if (!hasAccess) {
      throw new AppError('Unauthorized to view agent location', 403);
    }

    res.json({
      success: true,
      message: 'Agent location retrieved successfully',
      data: {
        agentId: agent.id,
        name: agent.user.name,
        latitude: agent.currentLatitude,
        longitude: agent.currentLongitude,
        lastLocationUpdate: agent.lastLocationUpdate,
        isAvailable: agent.isAvailable
      }
    });

  } catch (error) {
    next(error);
  }
});

// Calculate distance between two points
router.post('/distance', authenticateToken, async (req, res, next) => {
  try {
    const { error, value } = routeSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        details: error.details
      });
    }

    const { startLatitude, startLongitude, endLatitude, endLongitude } = value;
    const distance = locationService.calculateDistance(startLatitude, startLongitude, endLatitude, endLongitude);

    res.json({
      success: true,
      message: 'Distance calculated successfully',
      data: {
        distance: distance,
        unit: 'kilometers',
        estimatedDuration: Math.round(distance * 3) // Rough estimate: 3 minutes per km
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
