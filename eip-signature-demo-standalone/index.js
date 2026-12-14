
const { ethers } = require("ethers");

async function main() {

    // =================================
    // STEP 1: CREATE WALLET
    // =================================

    const wallet = ethers.Wallet.createRandom();

    console.log("\n========== WALLET ==========");
    console.log("Address:", wallet.address);


    // =================================
    // STEP 2: EIP-191 SIGN MESSAGE
    // =================================

    console.log("\n========== EIP-191 ==========");

    const message = "Hello Mudassir";

    // Sign normal message
    const signature191 = await wallet.signMessage(message);

    console.log("Message:", message);
    console.log("Signature:", signature191);

    // Recover signer address
    const recovered191 = ethers.verifyMessage(
        message,
        signature191
    );

    console.log("Recovered Address:", recovered191);

    console.log(
        "EIP-191 Valid:",
        recovered191 === wallet.address
    );


    // =================================
    // STEP 3: EIP-712 DOMAIN
    // =================================

    console.log("\n========== EIP-712 ==========");

    const domain = {
        name: "MySignatureApp",
        version: "1",
        chainId: 11155111,
        verifyingContract: "0x0000000000000000000000000000000000000001"
    };


    // =================================
    // STEP 4: EIP-712 TYPES
    // =================================

    const types = {
        Payment: [
            { name: "from", type: "address" },
            { name: "to", type: "address" },
            { name: "amount", type: "uint256" },
            { name: "nonce", type: "uint256" }
        ]
    };


    // =================================
    // STEP 5: EIP-712 MESSAGE DATA
    // =================================

    const value = {
        from: wallet.address,
        to: "0x000000000000000000000000000000000000dEaD",
        amount: ethers.parseEther("1"),
        nonce: 0
    };

    console.log("Domain:", domain);
    console.log("Types:", types);
    console.log("Value:", value);


    // =================================
    // STEP 6: SIGN EIP-712 DATA
    // =================================

    const signature712 = await wallet.signTypedData(
        domain,
        types,
        value
    );

    console.log("EIP-712 Signature:", signature712);


    // =================================
    // STEP 7: VERIFY EIP-712 SIGNATURE
    // =================================

    const recovered712 = ethers.verifyTypedData(
        domain,
        types,
        value,
        signature712
    );

    console.log("Recovered Address:", recovered712);

    console.log(
        "EIP-712 Valid:",
        recovered712 === wallet.address
    );


    // =================================
    // STEP 8: COMPARE BOTH
    // =================================

    console.log("\n========== COMPARISON ==========");

    console.log("Wallet Address:", wallet.address);
    console.log("EIP-191 Address:", recovered191);
    console.log("EIP-712 Address:", recovered712);

    console.log(
        "Both Signatures Valid:",
        recovered191 === wallet.address &&
        recovered712 === wallet.address
    );
}

main().catch(console.error);
