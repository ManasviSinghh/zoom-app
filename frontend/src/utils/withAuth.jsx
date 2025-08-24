import { useEffect } from "react";
import { useNavigate } from "react-router-dom"

const withAuth = (WrappedComponent) => {
    const AuthComponent = (props) => {
        const router = useNavigate();

        const isAuthenticated = () => {
            return !!localStorage.getItem("token");
        }

        useEffect(() => {
            if (!isAuthenticated()) {
                console.log('User not authenticated, redirecting to auth...');
                router("/auth");
            }
        }, [router]);

        if (!isAuthenticated()) {
            return <div>Redirecting...</div>;
        }

        return <WrappedComponent {...props} />
    }

    return AuthComponent;
}

export default withAuth;