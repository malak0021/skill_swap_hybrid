import { useEffect, useRef, useState } from 'react';

/** Avatar popover: open state + close on outside click. */
export function useUserMenu() {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return {
    showUserMenu,
    userMenuRef,
    toggleUserMenu: () => setShowUserMenu((v) => !v),
    closeUserMenu: () => setShowUserMenu(false),
  };
}
