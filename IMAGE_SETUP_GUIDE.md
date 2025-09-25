# Gas Bottle Images and Logo Setup Guide

## Current Status
Both apps currently use **placeholder images** from `https://via.placeholder.com/` URLs. I've created an image management system that allows you to easily replace these with your actual images.

## Required Images

### 1. Gas Bottle Brand Logos (7 brands)
Place these PNG/JPG files in both apps' `assets/images/logos/` folder:

```
📁 assets/images/logos/
├── ola-gaz-logo.png          # Ola Gaz brand logo
├── tradex-gaz-logo.png       # Tradex Gaz brand logo  
├── greenoil-gaz-logo.png     # Greenoil Gaz brand logo
├── bocom-gaz-logo.png        # Bocom Gaz brand logo
├── star-gaz-logo.png         # Star Gaz brand logo
├── sctm-gaz-logo.png         # SCTM Gaz brand logo
├── mrs-gaz-logo.png          # Mrs Gaz brand logo
└── app-logo.png              # Main app logo
```

### 2. Simplified Display System
**No separate gas bottle images needed!** The app will:
- Show the **brand logo** for each supplier
- Display the **size as text** (6kg, 12.5kg, 35kg)
- Customers understand the logo represents all sizes from that brand

## How to Add Your Images

### Step 1: Prepare Your Images
- **Logo dimensions**: 100x100px (square, PNG with transparent background recommended)
- **Gas bottle dimensions**: 150x200px (portrait orientation)
- **App logo dimensions**: 120x120px (square)
- **File format**: PNG or JPG
- **File naming**: Use exact names shown above (lowercase, hyphens)

### Step 2: Copy Images to Both Apps
```bash
# Customer App
cp your-images/logos/* /home/nduyz/Desktop/cursor/gas-delivery-platform/customer-app/assets/images/logos/

# Delivery Agent App  
cp your-images/logos/* /home/nduyz/Desktop/cursor/gas-delivery-platform/delivery-agent/assets/images/logos/
```

### Step 3: Enable Your Images in Code
After copying your images, uncomment the import lines in both apps:

**Customer App:** Edit `/customer-app/src/utils/imageHelpers.js`
**Delivery Agent App:** Edit `/delivery-agent/src/utils/imageHelpers.js`

Uncomment these lines:
```javascript
export const GAS_BOTTLE_LOGOS = {
  'ola_gaz': require('../../assets/images/logos/ola-gaz-logo.png'),
  'tradex_gaz': require('../../assets/images/logos/tradex-gaz-logo.png'),
  // ... uncomment all brand logos
};
```

### Step 4: The Apps Will Automatically Use Your Images
The image helper system will:
1. **Use your actual images** when uncommented
2. **Fall back to placeholder images** if images are missing
3. **Work seamlessly** with the simplified display system

## Current Placeholder System
While you prepare your images, the apps use these placeholders:

### Brand Colors & Placeholders:
- **Ola Gaz**: Orange (#FF5722) - "OLA"
- **Tradex Gaz**: Blue (#2196F3) - "TDX" 
- **Greenoil Gaz**: Green (#4CAF50) - "GRN"
- **Bocom Gaz**: Purple (#9C27B0) - "BCM"
- **Star Gaz**: Yellow (#FFC107) - "STR"
- **SCTM Gaz**: Blue Grey (#607D8B) - "SCTM"
- **Mrs Gaz**: Pink (#E91E63) - "MRS"

## Testing Your Images
1. Add your images to the folders
2. Restart the apps (`npx expo start`)
3. Your actual images will appear instead of placeholders
4. If an image is missing, the placeholder will still show

## Image Helper Functions Available
```javascript
import { getBrandLogo, getBottleImage, getAppLogo } from '../utils/imageHelpers';

// Get brand logo (with automatic fallback)
const logo = getBrandLogo('ola_gaz');

// Get bottle image by size (with automatic fallback)  
const bottleImage = getBottleImage('6kg');

// Get app logo (with automatic fallback)
const appLogo = getAppLogo();
```

## File Structure After Adding Images
```
gas-delivery-platform/
├── customer-app/
│   └── assets/images/
│       ├── logos/
│       │   ├── ola-gaz-logo.png ✅
│       │   ├── tradex-gaz-logo.png ✅
│       │   └── ... (all 7 brand logos + app logo)
│       └── gas-bottles/
│           ├── gas-bottle-6kg.png ✅
│           ├── gas-bottle-12kg.png ✅
│           └── gas-bottle-35kg.png ✅
└── delivery-agent/
    └── assets/images/
        ├── logos/ (same as customer app)
        └── gas-bottles/ (same as customer app)
```

## Next Steps
1. **Prepare your 11 image files** (7 logos + 3 bottles + 1 app logo)
2. **Copy them to both apps** using the exact file names above
3. **Restart the apps** to see your images
4. **Images will automatically appear** in all screens that show gas bottles or logos

The system is ready - just add your images and they'll work immediately! 🎨
