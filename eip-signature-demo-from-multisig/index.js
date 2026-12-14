import { ethers } from "ethers";

// ========================================
// 0. CONNECT TO MULTISIG
// ========================================

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL, undefined, { cacheTimeout: -1 });

// Two owners of the multisig
const owner1 = new ethers.Wallet(process.env.OWNER_1_KEY, provider);
const owner2 = new ethers.Wallet(process.env.OWNER_2_KEY, provider);

const multisig = new ethers.Contract(
    process.env.CONTRACT_ADDRESS,
    [
        "function deposit() payable",
        "function submitTransaction(address to, uint256 value, bytes data)",
        "function approveTransaction(uint256 id)",
        "function approveWithSignature(uint256 id, bytes signature)",
        "function executeTransaction(uint256 id)",
        "function getTransactionCount() view returns (uint256)",
        "function getApprovalCount(uint256 id) view returns (uint256)"
    ],
    owner1
);


// ========================================
// 1. CREATE WALLET
// ========================================

// owner2 is the signer in this file
const wallet = owner2;

console.log("\n========== WALLET ==========");

console.log("Address:", wallet.address);
console.log("Private Key:", wallet.privateKey);


// ========================================
// 2. EIP-191: SIGN MESSAGE
// ========================================

console.log("\n========== EIP-191 ==========");

const message = "Hello Mudassir";

// Sign message
const signature191 = await wallet.signMessage(message);

console.log("Original Message:", message);
console.log("EIP-191 Signature:", signature191);


// Verify signature
const recoveredAddress191 = ethers.verifyMessage(
    message,
    signature191
);

console.log("Original Wallet:", wallet.address);
console.log("Recovered Address:", recoveredAddress191);

console.log(
    "Signature Valid:",
    recoveredAddress191 === wallet.address
);


// ========================================
// 3. EIP-191: CHANGE MESSAGE TEST
// ========================================

const changedMessage = "Hello Ali";

const changedRecoveredAddress = ethers.verifyMessage(
    changedMessage,
    signature191
);

console.log("\nChanged Message:", changedMessage);
console.log("Recovered Address:", changedRecoveredAddress);

console.log(
    "Same Signer:",
    changedRecoveredAddress === wallet.address
);


// ========================================
// 4. EIP-712: DOMAIN
// ========================================

console.log("\n========== EIP-712 ==========");

const domain = {
    name: "DAO Treasury",
    version: "1",
    chainId: (await provider.getNetwork()).chainId,
    verifyingContract: process.env.CONTRACT_ADDRESS
};


// ========================================
// 5. EIP-712: TYPES
// ========================================

const types = {
    Transfer: [
        { name: "to", type: "address" },
        { name: "amount", type: "uint256" },
        { name: "nonce", type: "uint256" }
    ]
};


// ========================================
// 6. EIP-712: DATA
// ========================================

// owner1 submits the transaction, its id is used as the nonce
await (await multisig.submitTransaction(
    "0x000000000000000000000000000000000000dEaD",
    100,
    "0x"
)).wait();

const transferData = {
    to: "0x000000000000000000000000000000000000dEaD",
    amount: 100,
    nonce: (await multisig.getTransactionCount()) - 1n
};

console.log("Domain:", domain);
console.log("Types:", types);
console.log("Transfer Data:", transferData);


// ========================================
// 7. EIP-712: SIGN TYPED DATA
// ========================================

const signature712 = await wallet.signTypedData(
    domain,
    types,
    transferData
);

console.log("\nEIP-712 Signature:", signature712);


// ========================================
// 8. EIP-712: VERIFY SIGNATURE
// ========================================

const recoveredAddress712 = ethers.verifyTypedData(
    domain,
    types,
    transferData,
    signature712
);

console.log("Original Wallet:", wallet.address);
console.log("Recovered Address:", recoveredAddress712);

console.log(
    "Signature Valid:",
    recoveredAddress712 === wallet.address
);


// ========================================
// 9. CHANGE AMOUNT TEST
// ========================================

const changedTransferData = {
    to: "0x000000000000000000000000000000000000dEaD",
    amount: 500,
    nonce: transferData.nonce
};

const changedRecoveredAddress712 = ethers.verifyTypedData(
    domain,
    types,
    changedTransferData,
    signature712
);

console.log("\nOriginal Amount:", transferData.amount);
console.log("Changed Amount:", changedTransferData.amount);

console.log(
    "Same Signer After Changing Amount:",
    changedRecoveredAddress712 === wallet.address
);


// ========================================
// 10. CHANGE DOMAIN TEST
// ========================================

const changedDomain = {
    ...domain,
    chainId: 1
};

const changedDomainRecoveredAddress = ethers.verifyTypedData(
    changedDomain,
    types,
    transferData,
    signature712
);

console.log("\nOriginal Chain ID:", domain.chainId);
console.log("Changed Chain ID:", changedDomain.chainId);

console.log(
    "Same Signer After Changing Chain:",
    changedDomainRecoveredAddress === wallet.address
);


// ========================================
// 11. SEND SIGNATURE TO MULTISIG
// ========================================

console.log("\n========== MULTISIG ==========");

const id = transferData.nonce;

// owner1 pays gas, but the approval counts for owner2 (the signer)
await (await multisig.approveWithSignature(id, signature712)).wait();

// owner1 approves normally
await (await multisig.approveTransaction(id)).wait();

console.log("Approvals:", await multisig.getApprovalCount(id));

// Fund the multisig, then execute (2 approvals reached)
await (await multisig.deposit({ value: transferData.amount })).wait();
await (await multisig.executeTransaction(id)).wait();

console.log("Executed transaction:", id);


// ========================================
// 12. SUMMARY
// ========================================

console.log("\n========== SUMMARY ==========");

console.log("EIP-191: Simple Message Signing");
console.log("EIP-712: Structured Data Signing");
console.log("Both signatures generated and tested!");