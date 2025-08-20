# AccessMod React Backend

FastAPI backend for AccessMod React - Healthcare Accessibility Analysis.

## Features

- **Async FastAPI** with WebSocket support for real-time progress
- **Google Earth Engine** integration for geospatial analysis
- **IFRC API** integration for health facility data
- **OpenAI integration** for AI-powered reports
- **No database required** - stateless API design

## Setup

### 1. Create Virtual Environment

```bash
cd backend
python -m venv accessmod_env
source accessmod_env/bin/activate  # Linux/Mac
# or
accessmod_env\Scripts\activate     # Windows
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Environment Variables

Create `.env` file:

```env
# Optional - for AI features
OPENAI_API_KEY=your_openai_api_key_here

# Optional - for custom CORS origins
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

### 4. Google Earth Engine Setup

Copy your service account key to backend directory:
```bash
cp path/to/pyscript-297821-f9d7f42bb2f5.json ./
```

Or use user authentication:
```bash
earthengine authenticate
```

## Running the Server

### Development
```bash
python main.py
```

### Production
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## API Endpoints

### Health Check
- `GET /health` - Service health check

### Countries & Facilities
- `GET /api/v1/countries` - Get all countries with facilities
- `GET /api/v1/facilities/{country_iso3}` - Get facilities for country

### Analysis
- `POST /api/v1/analyze` - Start accessibility analysis
- `GET /api/v1/analysis/{analysis_id}/status` - Get analysis status
- `GET /api/v1/analysis/{analysis_id}/results` - Get analysis results
- `WS /api/v1/analysis/{analysis_id}/progress` - Real-time progress updates

### AI Features
- `POST /api/v1/ai/report` - Generate AI-powered report

## Analysis Flow

1. **Start Analysis** - POST to `/analyze` with parameters
2. **Real-time Updates** - Connect to WebSocket for progress
3. **Get Results** - Fetch final results when complete

## Demo vs Real Data

- **Demo Mode**: Uses sample data for testing
- **Real Mode**: Requires Google Earth Engine authentication

## Error Handling

The API handles:
- Google Earth Engine authentication failures
- IFRC API rate limiting and errors
- Analysis timeouts and failures
- WebSocket connection management