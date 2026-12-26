import React from 'react';
import '../styles/ModelErrorBoundary.css';

class ModelErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
            retryCount: 0
        };
    }

    static getDerivedStateFromError(error) {
        // Update state so the next render will show the fallback UI
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        // Log error details
        console.error('3D Model Error Boundary caught an error:', error, errorInfo);
        
        this.setState({
            error: error,
            errorInfo: errorInfo
        });
        
        // You can also log to an error reporting service here
        // Example: logErrorToService(error, errorInfo);
    }

    handleRetry = () => {
        this.setState(prevState => ({
            hasError: false,
            error: null,
            errorInfo: null,
            retryCount: prevState.retryCount + 1
        }));
    };

    handleReload = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="model-error-boundary">
                    <div className="error-content">
                        <div className="error-icon">
                            <i className="fas fa-exclamation-triangle"></i>
                        </div>
                        
                        <h3>3D Model Viewer Error</h3>
                        
                        <p className="error-message">
                            We encountered an issue loading the 3D model viewer. 
                            This could be due to browser compatibility, network issues, or resource loading problems.
                        </p>
                        
                        {/* Show error details in development mode */}
                        {import.meta.env.DEV && this.state.error && (
                            <details className="error-details">
                                <summary>Error Details (Development Only)</summary>
                                <pre className="error-stack">
                                    <strong>Error:</strong> {this.state.error.toString()}
                                    {this.state.errorInfo && (
                                        <>
                                            <br /><br />
                                            <strong>Stack Trace:</strong>
                                            {this.state.errorInfo.componentStack}
                                        </>
                                    )}
                                </pre>
                            </details>
                        )}
                        
                        <div className="error-actions">
                            <button 
                                className="retry-btn" 
                                onClick={this.handleRetry}
                                disabled={this.state.retryCount >= 3}
                            >
                                <i className="fas fa-redo"></i>
                                {this.state.retryCount >= 3 ? 'Max Retries Reached' : 'Try Again'}
                            </button>
                            
                            <button className="reload-btn" onClick={this.handleReload}>
                                <i className="fas fa-sync-alt"></i>
                                Reload Page
                            </button>
                        </div>
                        
                        <div className="error-help">
                            <h4>Troubleshooting Tips:</h4>
                            <ul>
                                <li>
                                    <i className="fas fa-check-circle"></i>
                                    Ensure you're using a modern browser (Chrome, Firefox, Safari, Edge)
                                </li>
                                <li>
                                    <i className="fas fa-check-circle"></i>
                                    Check your internet connection
                                </li>
                                <li>
                                    <i className="fas fa-check-circle"></i>
                                    Try clearing your browser cache and cookies
                                </li>
                                <li>
                                    <i className="fas fa-check-circle"></i>
                                    Disable browser extensions that might interfere with WebGL
                                </li>
                            </ul>
                            
                            <p className="contact-support">
                                Still having issues? <a href="/contact">Contact our support team</a>
                            </p>
                        </div>
                        
                        {/* Alternative content */}
                        <div className="alternative-content">
                            <h4>View Product Information</h4>
                            <p>While the 3D viewer is unavailable, you can still explore our products:</p>
                            <a href="/products" className="products-link">
                                <i className="fas fa-box-open"></i>
                                Browse Our Products
                            </a>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ModelErrorBoundary;