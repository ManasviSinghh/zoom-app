const IS_PROD = process.env.NODE_ENV === 'production';

const server = IS_PROD ?
    process.env.REACT_APP_BACKEND_URL || "https://your-deployed-backend-url.com" :
    process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";

// Debug log for development
if (!IS_PROD) {
    console.log('Backend URL:', server);
}

export default server;