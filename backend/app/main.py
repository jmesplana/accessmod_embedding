"""
FastAPI main application for AccessMod React backend
"""

import os
from dotenv import load_dotenv

# Load environment variables FIRST, before any other imports
env_path = os.path.join(os.path.dirname(__file__), '..', '.env')
load_dotenv(env_path)

import ee
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from .api.routes import router
from .core.ifrc_api import IFRCDataAPI


def create_app() -> FastAPI:
    """Create and configure FastAPI application"""
    
    app = FastAPI(
        title="AccessMod React API",
        description="Backend API for AccessMod React - Healthcare Accessibility Analysis",
        version="1.0.0"
    )
    
    # CORS configuration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],  # React dev server
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Include API routes
    app.include_router(router, prefix="/api/v1")
    
    # Startup event
    @app.on_event("startup")
    async def startup_event():
        """Initialize services on startup"""
        logger.info("Starting AccessMod React API...")
        
        # Initialize Google Earth Engine
        await initialize_earth_engine()
        
        logger.info("AccessMod React API started successfully!")
    
    @app.get("/")
    async def root():
        """Root endpoint"""
        return {"message": "AccessMod React API", "version": "1.0.0"}
    
    return app


async def initialize_earth_engine():
    """Initialize Google Earth Engine authentication"""
    try:
        # Try service account authentication first
        service_account_key = 'pyscript-297821-f9d7f42bb2f5.json'
        service_account_path = os.path.join(os.path.dirname(__file__), '..', '..', service_account_key)
        
        if os.path.exists(service_account_path):
            try:
                ee.Initialize(ee.ServiceAccountCredentials(
                    'earth-engine-service-key@earth-engine-468209.iam.gserviceaccount.com',
                    service_account_path
                ), project='earth-engine-468209')
                logger.info("✅ Earth Engine initialized with service account")
                return True
            except Exception as e:
                logger.warning(f"Service account auth failed: {e}")
        
        # Try user authentication
        for project_id in [None, 'earthengine-legacy', 'ee-' + os.getenv('USER', 'user')]:
            try:
                if project_id:
                    ee.Initialize(project=project_id)
                    logger.info(f"✅ Earth Engine initialized with project: {project_id}")
                else:
                    ee.Initialize()
                    logger.info("✅ Earth Engine initialized without explicit project")
                return True
            except Exception as e:
                logger.debug(f"Failed with project '{project_id}': {e}")
                continue
        
        logger.error("❌ Earth Engine authentication failed with all methods")
        return False
        
    except Exception as e:
        logger.error(f"❌ Earth Engine initialization error: {e}")
        return False


# Create app instance
app = create_app()