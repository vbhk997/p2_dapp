import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { CHAIN_ID, CHAIN_ID_HEX } from '../config';

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
    const [address, setAddress] = useState(null);
    const [provider, setProvider] = useState(null);
    const [signer, setSigner] = useState(null);
    const [chainError, setChainError] = useState(null);

    const connectWallet = useCallback(async () => {
        if (!window.ethereum) {
            alert('MetaMask is not installed. Please install it to use SwapX.');
            return;
        }
        try {
            const _provider = new ethers.BrowserProvider(window.ethereum);
            const accounts = await _provider.send('eth_requestAccounts', []);
            const _signer = await _provider.getSigner();
            const network = await _provider.getNetwork();

            if (Number(network.chainId) !== CHAIN_ID) {
                try {
                    await window.ethereum.request({
                        method: 'wallet_switchEthereumChain',
                        params: [{ chainId: CHAIN_ID_HEX }],
                    });
                } catch (switchErr) {
                    if (switchErr.code === 4902) {
                        await window.ethereum.request({
                            method: 'wallet_addEthereumChain',
                            params: [{
                                chainId: CHAIN_ID_HEX,
                                chainName: 'BNB Smart Chain Testnet',
                                nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 },
                                rpcUrls: ['https://data-seed-prebsc-1-s1.binance.org:8545'],
                                blockExplorerUrls: ['https://testnet.bscscan.com'],
                            }],
                        });
                    } else {
                        throw switchErr;
                    }
                }
            }
            setProvider(_provider);
            setSigner(_signer);
            setAddress(accounts[0]);
            setChainError(null);
        } catch (err) {
            console.error('Wallet connect error:', err);
            setChainError(err.message);
        }
    }, []);

    const disconnectWallet = useCallback(() => {
        setAddress(null);
        setProvider(null);
        setSigner(null);
    }, []);

    useEffect(() => {
        if (!window.ethereum) return;
        const handleAccountsChanged = (accounts) => {
            if (accounts.length === 0) disconnectWallet();
            else setAddress(accounts[0]);
        };
        const handleChainChanged = () => window.location.reload();
        window.ethereum.on('accountsChanged', handleAccountsChanged);
        window.ethereum.on('chainChanged', handleChainChanged);
        return () => {
            window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
            window.ethereum.removeListener('chainChanged', handleChainChanged);
        };
    }, [disconnectWallet]);

    return (
        <WalletContext.Provider value={{ address, provider, signer, connectWallet, disconnectWallet, chainError }}>
            {children}
        </WalletContext.Provider>
    );
}

export function useWallet() {
    return useContext(WalletContext);
}
