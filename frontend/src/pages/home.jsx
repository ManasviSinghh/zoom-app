import React, { useContext, useState } from 'react'
import withAuth from '../utils/withAuth'
import { useNavigate } from 'react-router-dom'
import "../App.css";
import { Button, IconButton, TextField, Alert } from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import { AuthContext } from '../contexts/AuthContext';

function HomeComponent() {
    const navigate = useNavigate();
    const [meetingCode, setMeetingCode] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const { addToUserHistory, logout } = useContext(AuthContext);

    const handleJoinVideoCall = async () => {
        try {
            if (!meetingCode.trim()) {
                setError("Please enter a meeting code");
                return;
            }

            setLoading(true);
            setError("");

            await addToUserHistory(meetingCode);
            navigate(`/${meetingCode}`);
        } catch (error) {
            console.error('Error joining meeting:', error);
            setError("Failed to join meeting. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    const generateRandomMeeting = () => {
        const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        setMeetingCode(randomCode);
    }

    return (
        <>
            <div className="navBar">
                <div style={{ display: "flex", alignItems: "center" }}>
                    <h2>Apna Video Call</h2>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <IconButton 
                        onClick={() => navigate("/history")}
                        title="View History"
                    >
                        <RestoreIcon />
                    </IconButton>
                    <span>History</span>

                    <Button 
                        onClick={logout}
                        variant="outlined"
                        color="error"
                    >
                        Logout
                    </Button>
                </div>
            </div>

            <div className="meetContainer">
                <div className="leftPanel">
                    <div>
                        <h2>Providing Quality Video Call Just Like Quality Education</h2>

                        {error && (
                            <Alert severity="error" sx={{ mb: 2 }}>
                                {error}
                            </Alert>
                        )}

                        <div style={{ display: 'flex', flexDirection: 'column', gap: "15px", maxWidth: "400px" }}>
                            <TextField 
                                onChange={e => setMeetingCode(e.target.value)} 
                                value={meetingCode}
                                id="outlined-basic" 
                                label="Meeting Code" 
                                variant="outlined"
                                fullWidth
                                placeholder="Enter meeting code or generate one"
                            />
                            
                            <div style={{ display: 'flex', gap: "10px" }}>
                                <Button 
                                    onClick={handleJoinVideoCall} 
                                    variant='contained'
                                    disabled={loading}
                                    sx={{ flex: 1 }}
                                >
                                    {loading ? 'Joining...' : 'Join Meeting'}
                                </Button>
                                
                                <Button 
                                    onClick={generateRandomMeeting}
                                    variant='outlined'
                                    disabled={loading}
                                >
                                    Generate Code
                                </Button>
                            </div>

                            <div style={{ textAlign: 'center', color: '#666', fontSize: '0.9rem' }}>
                                <p>Or share your meeting code with others to start a video call</p>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className='rightPanel'>
                    <img src='/logo3.png' alt="Video call illustration" />
                </div>
            </div>
        </>
    )
}

export default withAuth(HomeComponent)