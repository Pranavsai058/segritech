import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../styles/explore_coming_soon.css';

const ExploreComingSoon = () => {
    const [particles, setParticles] = useState([]);
    const [konamiSequence, setKonamiSequence] = useState([]);
    const [rainbowMode, setRainbowMode] = useState(false);

    // Konami code sequence: ↑↑↓↓←→←→BA
    const konamiCode = [38, 38, 40, 40, 37, 39, 37, 39, 66, 65];

    // Generate particles on mount
    useEffect(() => {
        const particleCount = 50;
        const generatedParticles = [];

        for (let i = 0; i < particleCount; i++) {
            generatedParticles.push({
                id: i,
                left: Math.random() * 100,
                top: Math.random() * 100,
                animationDelay: Math.random() * 6,
                animationDuration: Math.random() * 3 + 3
            });
        }

        setParticles(generatedParticles);
    }, []);

    // Konami code easter egg
    useEffect(() => {
        const handleKeyDown = (e) => {
            setKonamiSequence((prev) => {
                const newSequence = [...prev, e.keyCode];
                // Keep only last 10 keys
                if (newSequence.length > konamiCode.length) {
                    newSequence.shift();
                }

                // Check if Konami code matches
                if (newSequence.join(',') === konamiCode.join(',')) {
                    alert('🎉 Konami Code activated! You found the easter egg! 🥚');
                    setRainbowMode(true);
                    setTimeout(() => {
                        setRainbowMode(false);
                    }, 10000);
                }

                return newSequence;
            });
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Handle meme GIF click
    const handleMemeClick = (e) => {
        e.target.style.transform = 'rotate(360deg) scale(1.1)';
        setTimeout(() => {
            e.target.style.transform = 'rotate(0deg) scale(1)';
        }, 1000);
    };

    // Emoji rain items
    const emojiRain = [
        
    ];

    return (
        <div className={`coming-soon-page ${rainbowMode ? 'rainbow-mode' : ''}`}>
            {/* Animated particles background */}
            <div className="particles">
                {particles.map((particle) => (
                    <div
                        key={particle.id}
                        className="particle"
                        style={{
                            left: `${particle.left}%`,
                            top: `${particle.top}%`,
                            animationDelay: `${particle.animationDelay}s`,
                            animationDuration: `${particle.animationDuration}s`
                        }}
                    />
                ))}
            </div>

            {/* Emoji rain */}
            {emojiRain.map((item, index) => (
                <div
                    key={index}
                    className="emoji-rain"
                    style={{
                        animationDelay: `${item.delay}s`,
                        left: item.left
                    }}
                >
                    {item.emoji}
                </div>
            ))}

            {/* Main content */}
            <div className="main-container" style={{ paddingTop : '120px' }}>
                <div className="coming-soon-box">
                    <h1 className="coming-soon-title">
                        <i className="fas fa-rocket" style={{ marginRight: '20px' }}></i>
                        Coming Soon!
                    </h1>

                    <p className="subtitle">
                        <i className="fas fa-tools" style={{ marginRight: '10px' }}></i>
                        We're cooking up something amazing! 🧑‍🍳
                    </p>

                    <div className="meme-container">
                        <img
                            src="https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif"
                            alt="Funny programming meme"
                            className="meme-gif"
                            onClick={handleMemeClick}
                        />
                    </div>

                    <p className="description">
                        Our engineers are working around the clock to bring you the most advanced agricultural exploration tools.
                    </p>

                    <Link to="/" className="back-button" onClick={() => window.scrollTo(0, 0)}>
                        <i className="fas fa-home"></i>
                        Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ExploreComingSoon;