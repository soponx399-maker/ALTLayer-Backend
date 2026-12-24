require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { ethers } = require("ethers");

const app = express();
app.use(express.json());
app.use(cors());

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

const ERC20_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address account) view returns (uint256)",
];

const tokenContract = new ethers.Contract(
  process.env.TOKEN_ADDRESS,
  ERC20_ABI,
  wallet
);

app.post("/api/withdraw", async (req, res) => {
  try {
    const { to, amount } = req.body;
    if (!to || !amount) {
      return res.status(400).json({ ok: false, error: "Address and amount required" });
    }

    const decimals = await tokenContract.decimals();
    const parsedAmount = ethers.parseUnits(String(amount), decimals);

    const balance = await tokenContract.balanceOf(wallet.address);
    if (balance < parsedAmount) {
      return res.status(400).json({ ok: false, error: "Insufficient balance in treasury" });
    }

    const tx = await tokenContract.transfer(to, parsedAmount);
    await tx.wait(1);

    res.json({
      ok: true,
      txHash: tx.hash,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log("Server running");
});
