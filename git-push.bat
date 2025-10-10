@echo off
echo ========================================
echo Git Push Script - MBOAGASBOTTLESPACE
echo ========================================
echo.

REM Initialize git if not already initialized
if not exist .git (
    echo Initializing Git repository...
    git init
    echo.
)

REM Add remote repository
echo Setting up remote repository...
git remote remove origin 2>nul
git remote add origin https://github.com/ndouya/MBOAGASBOTTLESPACE.git
echo.

REM Get current date for branch name
for /f "tokens=2-4 delims=/ " %%a in ('date /t') do (set mydate=%%c-%%a-%%b)
set branchname=today-%mydate%

echo Creating and switching to branch: %branchname%
git checkout -b %branchname% 2>nul || git checkout %branchname%
echo.

REM Add all files
echo Adding all files to git...
git add .
echo.

REM Commit changes
echo Committing changes...
git commit -m "Gas Bottle Delivery App - Complete Implementation

Features:
- Multi-brand support (TRADEX, TOTAL, OILIBYA, CAMGAZ, SCTM)
- Nkwa Pay payment integration
- Image upload system
- Search and recommendations
- Reviews and ratings
- Promo codes system
- Complete API with 4 user roles
- Full documentation

Date: %date% %time%"
echo.

REM Push to remote
echo Pushing to GitHub...
git push -u origin %branchname%
echo.

echo ========================================
echo Push completed successfully!
echo Branch: %branchname%
echo Repository: https://github.com/ndouya/MBOAGASBOTTLESPACE.git
echo ========================================
pause
