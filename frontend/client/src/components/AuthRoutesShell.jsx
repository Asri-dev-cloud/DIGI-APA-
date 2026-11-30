import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AuthLayout from './AuthLayout';

function getAuthMode(pathname) {
  if (pathname.startsWith('/login')) return 'signin';
  if (pathname.startsWith('/forgot-password')) return 'recovery';
  return 'signup';
}

export default function AuthRoutesShell() {
  const { pathname } = useLocation();
  const authMode = getAuthMode(pathname);

  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Reset password focus/visibility when navigating between auth pages
  useEffect(() => {
    setIsPasswordFocused(false);
    setShowPassword(false);
  }, [pathname]);

  return (
    <AuthLayout
      authMode={authMode}
      isPasswordFocused={isPasswordFocused}
      showPassword={showPassword}
    >
      <Outlet
        context={{
          isPasswordFocused,
          setIsPasswordFocused,
          showPassword,
          setShowPassword,
        }}
      />
    </AuthLayout>
  );
}
