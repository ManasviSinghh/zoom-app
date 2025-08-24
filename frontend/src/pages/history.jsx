import React, { useContext, useEffect, useState, useCallback } from 'react'
import { AuthContext } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom';
import { 
    Card, 
    CardContent, 
    Typography, 
    IconButton, 
    Alert,
    Container,
    Box,
    Button
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import VideoCallIcon from '@mui/icons-material/VideoCall';

export default function History() {
    const { getHistoryOfUser } = useContext(AuthContext);
    const [meetings, setMeetings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const routeTo = useNavigate();

    const fetchHistory = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const history = await getHistoryOfUser();
            setMeetings(history || []);
        } catch (error) {
            console.error('Error fetching history:', error);
            setError("Failed to load meeting history");
        } finally {
            setLoading(false);
        }
    }, [getHistoryOfUser]);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const day = date.getDate().toString().padStart(2, "0");
        const month = (date.getMonth() + 1).toString().padStart(2, "0");
        const year = date.getFullYear();
        const time = date.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        return `${day}/${month}/${year} at ${time}`;
    }

    const rejoinMeeting = (meetingCode) => {
        routeTo(`/${meetingCode}`);
    }

    if (loading) {
        return (
            <Container>
                <Box sx={{ textAlign: 'center', mt: 4 }}>
                    <Typography>Loading meeting history...</Typography>
                </Box>
            </Container>
        );
    }

    return (
        <Container maxWidth="md" sx={{ mt: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <IconButton 
                    onClick={() => routeTo("/home")}
                    sx={{ mr: 2 }}
                >
                    <HomeIcon />
                </IconButton>
                <Typography variant="h4" component="h1">
                    Meeting History
                </Typography>
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            )}

            {meetings.length === 0 ? (
                <Box sx={{ textAlign: 'center', mt: 4 }}>
                    <VideoCallIcon sx={{ fontSize: 60, color: 'grey.400', mb: 2 }} />
                    <Typography variant="h6" color="text.secondary">
                        No meeting history yet
                    </Typography>
                    <Typography color="text.secondary" sx={{ mb: 2 }}>
                        Your past meetings will appear here
                    </Typography>
                    <Button 
                        variant="contained" 
                        onClick={() => routeTo("/home")}
                    >
                        Start Your First Meeting
                    </Button>
                </Box>
            ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {meetings.map((meeting, index) => (
                        <Card 
                            key={index} 
                            variant="outlined"
                            sx={{ 
                                '&:hover': { 
                                    boxShadow: 2,
                                    cursor: 'pointer'
                                }
                            }}
                        >
                            <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Box>
                                    <Typography variant="h6" component="div" sx={{ mb: 1 }}>
                                        Meeting: {meeting.meetingCode}
                                    </Typography>
                                    <Typography color="text.secondary">
                                        {formatDate(meeting.date)}
                                    </Typography>
                                </Box>
                                <Button
                                    variant="outlined"
                                    onClick={() => rejoinMeeting(meeting.meetingCode)}
                                    startIcon={<VideoCallIcon />}
                                >
                                    Rejoin
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </Box>
            )}
        </Container>
    )
}