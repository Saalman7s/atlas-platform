'use client';

import { useContext, createContext } from 'react';

interface NavigationLoadingContextType {
  isLoading: boolean;
  startLoading: () => void;
}

export const NavigationLoadingContext = createContext<NavigationLoadingContextType>({
  isLoading: false,
  startLoading: () => {},
});

export const useNavigationLoading = () => useContext(NavigationLoadingContext);
