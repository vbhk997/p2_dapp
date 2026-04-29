import { ethers } from 'ethers';

const POOL_ADDRESS = '0x45125fa442c15aC487B249C2f94cc4Bc1Ba82a79';
const RPC_URL = 'https://bsc-testnet-rpc.publicnode.com';
const BLOCK_WINDOW = 49999;

// Replace the event signature below with your actual Swap event
const POOL_ABI = [
    'event Swap(address indexed user, address tokenIn, address tokenOut, uint256 amountIn, uint256 amountOut)'
];

export async function fetchSwapEvents(limit = 50) {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(POOL_ADDRESS, POOL_ABI, provider);

    const latest = await provider.getBlockNumber();
    const fromBlock = Math.max(0, latest - BLOCK_WINDOW);

    const events = await contract.queryFilter('Swap', fromBlock, latest);

    return events
        .reverse()
        .slice(0, limit)
        .map(e => ({
            user: e.args.user,
            tokenIn: e.args.tokenIn,
            tokenOut: e.args.tokenOut,
            amountIn: e.args.amountIn,
            amountOut: e.args.amountOut,
            txHash: e.transactionHash,
            block: e.blockNumber,
        }));
}