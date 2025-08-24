import axios from "axios";
import httpStatus from "http-status";
import { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import server from "../environment";

export const AuthContext = createContext({});

const client = axios.create({
    baseURL: `${server}/api/v1/users`,
    timeout: 10000,
    withCredentials: true
});

// Request interceptor
client.interceptors.request.use(
    (config) => {
        console.log('Making request to:', config.baseURL + config.url);
        return config;
    },
    (error) => {
        console.error('Request error:', error);
        return Promise.reject(error);
    }
);

// Response interceptor
client.interceptors.response.use(
    (response) => {
        console.log('Response received:', response.status, response.data);
        return response;
    },
    (error) => {
        console.error('Response error:', {
            status: error.response?.status,
            data: error.response?.data,
            message: error.message
        });
        return Promise.reject(error);
    }
);

export const AuthProvider = ({ children }) => {
    const authContext = useContext(AuthContext);
    const [userData, setUserData] = useState(authContext);
    const router = useNavigate();

    const handleRegister = async (name, username, password) => {
        try {
            console.log('Attempting registration...');
            
            if (!name || !username || !password) {
                throw new Error("All fields are required");
            }

            const request = await client.post("/register", {
                name: name.trim(),
                username: username.trim(),
                password: password
            });

            if (request.status === httpStatus.CREATED) {
                console.log('Registration successful');
                return request.data.message;
            }
        } catch (err) {
            console.error('Registration failed:', err);
            throw err;
        }
    }

    const handleLogin = async (username, password) => {
        try {
            console.log('Attempting login...');
            
            if (!username || !password) {
                throw new Error("Username and password are required");
            }

            const request = await client.post("/login", {
                username: username.trim(),
                password: password
            });

            if (request.status === httpStatus.OK) {
                localStorage.setItem("token", request.data.token);
                setUserData({ token: request.data.token });
                console.log('Login successful, redirecting to home...');
                router("/home");
                return request.data;
            }
        } catch (err) {
            console.error('Login failed:', err);
            throw err;
        }
    }

    const getHistoryOfUser = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                throw new Error("No authentication token found");
            }

            const request = await client.get("/get_all_activity", {
                params: { token: token }
            });
            return request.data;
        } catch (err) {
            console.error('Get history error:', err);
            throw err;
        }
    }

    const addToUserHistory = async (meetingCode) => {
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                throw new Error("No authentication token found");
            }

            if (!meetingCode) {
                throw new Error("Meeting code is required");
            }

            const request = await client.post("/add_to_activity", {
                token: token,
                meeting_code: meetingCode.trim()
            });
            return request;
        } catch (e) {
            console.error('Add to history error:', e);
            throw e;
        }
    }

    const logout = () => {
        localStorage.removeItem("token");
        setUserData({});
        router("/auth");
    }

    const data = {
        userData, 
        setUserData, 
        addToUserHistory, 
        getHistoryOfUser, 
        handleRegister, 
        handleLogin,
        logout
    }

    return (
        <AuthContext.Provider value={data}>
            {children}
        </AuthContext.Provider>
    )
}