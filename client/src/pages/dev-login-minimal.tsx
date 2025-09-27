import { useState, useEffect } from "react";

interface DevUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  salonId?: string;
}

interface DevLoginResponse {
  users: DevUser[];
}

function getRoleColor(role: string) {
  switch (role) {
    case 'super_admin': return '#ef4444';
    case 'salon_admin': return '#3b82f6';
    case 'staff_member': return '#10b981';
    case 'customer': return '#6b7280';
    default: return '#6b7280';
  }
}

export default function DevLoginMinimal() {
  const [devUsers, setDevUsers] = useState<DevUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Fetch dev users using direct API call - only in development
  useEffect(() => {
    // Guard against running in production
    if (import.meta.env.PROD) {
      setIsLoading(false);
      return;
    }

    const fetchDevUsers = async () => {
      try {
        const res = await fetch('/api/dev/users', { credentials: 'include' });
        if (res.ok) {
          const data: DevLoginResponse = await res.json();
          setDevUsers(data.users);
        } else {
          console.error('Failed to fetch dev users');
        }
      } catch (error) {
        console.error('Error fetching dev users:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDevUsers();
  }, []);

  // Role-based redirect logic - uses actual routes that exist
  const getRedirectPath = (role: string, user: any) => {
    switch (role) {
      case 'super_admin':
        return '/admin';
      case 'salon_admin':
        // For salon admins, check if their salon has completed onboarding
        if (user.salon && user.salon.onboarding_completed) {
          return '/dashboard'; // Go to salon dashboard if onboarding is complete
        } else {
          return '/onboarding'; // Go to onboarding if not complete
        }
      case 'staff_member':
        // Staff members use salon dashboard (no dedicated staff dashboard yet)
        return '/dashboard';
      case 'customer':
        return '/'; // Customers stay on public site
      default:
        return '/';
    }
  };

  // Safe login function using direct API call
  const handleLogin = async (userId: string) => {
    setIsLoggingIn(true);
    
    try {
      const res = await fetch('/api/dev/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
        credentials: 'include',
      });

      if (res.ok) {
        // Fetch authoritative user data from server instead of using client state
        const authRes = await fetch('/api/auth/user', { credentials: 'include' });
        
        if (authRes.ok) {
          const user = await authRes.json();
          const redirectPath = getRedirectPath(user.role, user);
          
          // Safe role display handling
          const roleDisplay = user.role ? user.role.replace('_', ' ') : 'user';
          alert(`Development Login Successful: Redirecting to ${roleDisplay} dashboard...`);
          
          // Use window.location for navigation (wouter navigation requires context)
          window.location.href = redirectPath;
        } else {
          alert("Login successful but unable to fetch user data. Redirecting to home...");
          window.location.href = '/';
        }
      } else {
        const errorData = await res.json();
        alert(`Login Failed: ${errorData.message || "Failed to login as development user."}`);
      }
    } catch (error: any) {
      alert(`Login Failed: ${error.message || "Failed to login as development user."}`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (import.meta.env.PROD) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#f8fafc'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '400px',
          padding: '24px',
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
        }}>
          <h1 style={{ color: '#ef4444', fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>
            Development Only
          </h1>
          <p style={{ color: '#6b7280' }}>
            This page is only available in development mode.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#f8fafc'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '800px',
          padding: '24px',
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
        }}>
          <h1 style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '8px' }}>
            Development Login
          </h1>
          <p style={{ color: '#6b7280', marginBottom: '32px' }}>
            Loading development users...
          </p>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            padding: '32px' 
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              border: '2px solid #e5e7eb',
              borderTop: '2px solid #1f2937',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      backgroundColor: '#f8fafc',
      padding: '16px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '1000px',
        padding: '24px',
        backgroundColor: 'white',
        borderRadius: '8px',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
      }}>
        <h1 style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '8px' }}>
          Development Login
        </h1>
        <p style={{ color: '#6b7280', marginBottom: '32px' }}>
          Choose a development user to login as. This bypasses normal authentication for testing.
        </p>
        
        {devUsers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px' }}>
            <p style={{ color: '#6b7280' }}>No development users available.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {devUsers.map((user) => (
              <div key={user.id} style={{
                padding: '16px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'background-color 0.2s',
                backgroundColor: '#fafafa'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    backgroundColor: getRoleColor(user.role),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 'bold',
                    fontSize: '18px'
                  }}>
                    {user.firstName[0]}{user.lastName[0]}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>
                      {user.firstName} {user.lastName}
                    </h3>
                    <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '8px' }}>
                      {user.email}
                    </p>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span style={{
                        backgroundColor: getRoleColor(user.role),
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: '500'
                      }}>
                        {user.role.replace('_', ' ')}
                      </span>
                      {user.salonId && (
                        <span style={{
                          backgroundColor: '#f3f4f6',
                          color: '#374151',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          border: '1px solid #d1d5db'
                        }}>
                          Salon ID: {user.salonId}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleLogin(user.id)}
                  disabled={isLoggingIn}
                  style={{
                    backgroundColor: isLoggingIn ? '#d1d5db' : '#3b82f6',
                    color: 'white',
                    padding: '8px 16px',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: isLoggingIn ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    fontWeight: '500'
                  }}
                  data-testid={`login-${user.role}`}
                >
                  {isLoggingIn ? 'Logging in...' : 'Login as User'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}