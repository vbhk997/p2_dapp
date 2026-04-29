import { ethers } from 'ethers';
import { ADDRESSES } from '../config';
import { POOL_ABI as LiquidityPoolABI } from '../abi/LiquidityPool.js';
import { ERC20_ABI as ERC20ABI } from '../abi/ERC20.js';

export function getPoolContract(providerOrSigner) {
    return new ethers.Contract(ADDRESSES.LiquidityPool, LiquidityPoolABI, providerOrSigner);
}

export function getTokenAContract(providerOrSigner) {
    return new ethers.Contract(ADDRESSES.TokenA, ERC20ABI, providerOrSigner);
}

export function getTokenBContract(providerOrSigner) {
    return new ethers.Contract(ADDRESSES.TokenB, ERC20ABI, providerOrSigner);
}

export function getTokenContract(address, providerOrSigner) {
    return new ethers.Contract(address, ERC20ABI, providerOrSigner);
}

export function getAmountOut(amountIn, reserveIn, reserveOut) {
    if (!amountIn || amountIn === 0n || reserveIn === 0n || reserveOut === 0n) return 0n;
    const amountInAfterFee = (amountIn * 997n) / 1000n;
    return (reserveOut * amountInAfterFee) / (reserveIn + amountInAfterFee);
}

export function truncateAddress(addr) {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export async function ensureApproval(tokenContract, ownerAddress, spenderAddress, amountWei) {
    const allowance = await tokenContract.allowance(ownerAddress, spenderAddress);
    if (allowance < amountWei) {
        const tx = await tokenContract.approve(spenderAddress, ethers.MaxUint256);
        await tx.wait();
    }
}
