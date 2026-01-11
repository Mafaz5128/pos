import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const SettingsContext = createContext();

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (!context) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
};

export const SettingsProvider = ({ children }) => {
    const [settings, setSettings] = useState({
        currency: 'Rs',
        shopName: 'OneCafe',
        shopAddress: '',
        shopPhone: '',
        shopEmail: '',
        shopLogo: '',
        billFooter: 'Thank you for your visit!',
        defaultBillSize: '80mm',
        theme: 'dark'
    });

    const fetchSettings = async () => {
        const token = localStorage.getItem('token');
        if (!token) return; // Don't fetch if not logged in

        try {
            const res = await api.get('/settings');
            if (res.data.success && res.data.settings) {
                setSettings(prev => ({
                    ...prev,
                    ...res.data.settings
                }));
            }
        } catch (error) {
            console.error('Error loading settings:', error);
            // Fallback to localStorage if API fails
            const saved = localStorage.getItem('app_settings');
            if (saved) setSettings(JSON.parse(saved));
        }
    };

    // Fetch settings from backend on load
    useEffect(() => {
        fetchSettings();
    }, []);

    // Helper to update a single setting
    const updateSetting = async (key, value) => {
        setSettings(prev => {
            const newSettings = { ...prev, [key]: value };
            localStorage.setItem('app_settings', JSON.stringify(newSettings));
            return newSettings;
        });

        try {
            await api.put(`/settings/${key}`, { value });
        } catch (error) {
            console.error(`Failed to update setting ${key}:`, error);
        }
    };

    // Helper to upload shop logo
    const uploadLogo = async (file) => {
        const formData = new FormData();
        formData.append('logo', file);

        try {
            const res = await api.post('/settings/logo', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            if (res.data.success) {
                setSettings(prev => ({
                    ...prev,
                    shopLogo: res.data.logoUrl
                }));
                return res.data.logoUrl;
            }
        } catch (error) {
            console.error('Failed to upload logo:', error);
            throw error;
        }
    };

    const value = {
        ...settings,
        setCurrency: (val) => updateSetting('currency', val),
        setShopName: (val) => updateSetting('shopName', val),
        setShopAddress: (val) => updateSetting('shopAddress', val),
        setShopPhone: (val) => updateSetting('shopPhone', val),
        setShopEmail: (val) => updateSetting('shopEmail', val),
        setBillFooter: (val) => updateSetting('billFooter', val),
        setDefaultBillSize: (val) => updateSetting('defaultBillSize', val),
        setTheme: (val) => updateSetting('theme', val),
        updateSetting,
        uploadLogo,
        refreshSettings: fetchSettings
    };

    return (
        <SettingsContext.Provider value={value}>
            {children}
        </SettingsContext.Provider>
    );
};
