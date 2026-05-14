import React, { useState, useCallback } from "react";
import { Carousel } from "react-bootstrap";
import Web3 from "web3";
import "./index.css";

/* ─────────────────────────────────────────────
   Tiny helpers
───────────────────────────────────────────── */
const shortenAddr = (addr) =>
  addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";

const copyToClipboard = (text) => navigator.clipboard.writeText(text);

/* ─────────────────────────────────────────────
   Wallet Modal
───────────────────────────────────────────── */
function WalletModal({ onClose, web3, account, balance, refreshBalance }) {
  const [activeTab, setActiveTab] = useState("overview"); // overview | send | receive
  const [toAddress, setToAddress]   = useState("");
  const [amount, setAmount]         = useState("");
  const [txStatus, setTxStatus]     = useState(null);  // null | "pending" | "success" | "error"
  const [txHash, setTxHash]         = useState("");
  const [txError, setTxError]       = useState("");
  const [copied, setCopied]         = useState(false);

  /* ── Send ETH ── */
  const handleSend = async () => {
    if (!toAddress || !amount) return;
    setTxStatus("pending");
    setTxHash("");
    setTxError("");
    try {
      const weiAmount = web3.utils.toWei(amount, "ether");
      const tx = await web3.eth.sendTransaction({
        from: account,
        to: toAddress,
        value: weiAmount,
        gas: 21000,
      });
      setTxHash(tx.transactionHash);
      setTxStatus("success");
      setToAddress("");
      setAmount("");
      refreshBalance();
    } catch (err) {
      setTxError(err?.message || "Transaction failed");
      setTxStatus("error");
    }
  };

  /* ── Copy address ── */
  const handleCopy = () => {
    copyToClipboard(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="wm-overlay" onClick={onClose}>
      <div className="wm-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="wm-header">
          <div className="wm-header-left">
            <span className="wm-dot" />
            <span className="wm-title">ETH Wallet</span>
          </div>
          <button className="wm-close" onClick={onClose}>✕</button>
        </div>

        {/* Account strip */}
        <div className="wm-account-strip">
          <div className="wm-avatar">{account.slice(2, 4).toUpperCase()}</div>
          <div>
            <div className="wm-addr">{shortenAddr(account)}</div>
            <div className="wm-network">Ethereum Mainnet</div>
          </div>
        </div>

        {/* Balance card */}
        <div className="wm-balance-card">
          <p className="wm-balance-label">Total Balance</p>
          <h2 className="wm-balance-value">
            {parseFloat(balance).toFixed(6)}
            <span className="wm-balance-unit"> ETH</span>
          </h2>
          <button className="wm-refresh-btn" onClick={refreshBalance} title="Refresh">
            ⟳ Refresh
          </button>
        </div>

        {/* Tab bar */}
        <div className="wm-tabs">
          {["overview", "send", "receive"].map((t) => (
            <button
              key={t}
              className={`wm-tab ${activeTab === t ? "active" : ""}`}
              onClick={() => { setActiveTab(t); setTxStatus(null); }}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* ── Overview ── */}
        {activeTab === "overview" && (
          <div className="wm-tab-body">
            <div className="wm-info-row">
              <span className="wm-info-key">Full Address</span>
              <span className="wm-info-val wm-mono">{account}</span>
            </div>
            <div className="wm-info-row">
              <span className="wm-info-key">Network</span>
              <span className="wm-info-val">Ethereum Mainnet</span>
            </div>
            <div className="wm-info-row">
              <span className="wm-info-key">Balance</span>
              <span className="wm-info-val">{parseFloat(balance).toFixed(6)} ETH</span>
            </div>
            <div className="wm-quick-btns">
              <button className="wm-action-btn" onClick={() => setActiveTab("send")}>
                ↑ Send
              </button>
              <button className="wm-action-btn secondary" onClick={() => setActiveTab("receive")}>
                ↓ Receive
              </button>
            </div>
          </div>
        )}

        {/* ── Send ETH ── */}
        {activeTab === "send" && (
          <div className="wm-tab-body">
            <label className="wm-label">Recipient Address</label>
            <input
              className="wm-input"
              placeholder="0x…"
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
              disabled={txStatus === "pending"}
            />

            <label className="wm-label" style={{ marginTop: 14 }}>Amount (ETH)</label>
            <div className="wm-amount-row">
              <input
                className="wm-input"
                type="number"
                min="0"
                step="0.001"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={txStatus === "pending"}
              />
              <span className="wm-eth-badge">ETH</span>
            </div>

            <div className="wm-fee-note">Estimated gas: 21,000 units (~standard transfer)</div>

            <button
              className={`wm-send-btn ${txStatus === "pending" ? "loading" : ""}`}
              onClick={handleSend}
              disabled={txStatus === "pending" || !toAddress || !amount}
            >
              {txStatus === "pending" ? (
                <><span className="wm-spinner" /> Confirming…</>
              ) : "Send ETH →"}
            </button>

            {txStatus === "success" && (
              <div className="wm-status success">
                ✅ Transaction sent!
                <a
                  href={`https://etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="wm-etherscan-link"
                >
                  View on Etherscan ↗
                </a>
              </div>
            )}
            {txStatus === "error" && (
              <div className="wm-status error">
                ❌ {txError}
              </div>
            )}
          </div>
        )}

        {/* ── Receive ETH ── */}
        {activeTab === "receive" && (
          <div className="wm-tab-body">
            <p className="wm-receive-hint">
              Share your address below to receive ETH from anyone.
            </p>

            {/* Simple SVG QR placeholder (visual only) */}
            <div className="wm-qr-wrap">
              <svg viewBox="0 0 80 80" className="wm-qr-svg" xmlns="http://www.w3.org/2000/svg">
                {/* Corner squares */}
                <rect x="5"  y="5"  width="20" height="20" rx="2" fill="none" stroke="#02a763" strokeWidth="3"/>
                <rect x="9"  y="9"  width="12" height="12" rx="1" fill="#02a763"/>
                <rect x="55" y="5"  width="20" height="20" rx="2" fill="none" stroke="#02a763" strokeWidth="3"/>
                <rect x="59" y="9"  width="12" height="12" rx="1" fill="#02a763"/>
                <rect x="5"  y="55" width="20" height="20" rx="2" fill="none" stroke="#02a763" strokeWidth="3"/>
                <rect x="9"  y="59" width="12" height="12" rx="1" fill="#02a763"/>
                {/* Data dots */}
                {[30,35,40,45,30,40,35,45,30,35,40,45,50,55,60,65,30,65,50,65].map((cx, i) => (
                  <rect key={i} x={cx} y={30 + (i % 6) * 8} width="4" height="4" rx="1" fill="#02a763" opacity={i%3===0?1:0.5}/>
                ))}
              </svg>
              <p className="wm-qr-note">Scan to get address</p>
            </div>

            <div className="wm-addr-box">
              <span className="wm-mono wm-addr-text">{account}</span>
              <button className="wm-copy-btn" onClick={handleCopy}>
                {copied ? "✓ Copied!" : "Copy"}
              </button>
            </div>
          </div>
        )}

        <div className="wm-footer">
          Secured by MetaMask · Web3.js
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main Banner Component
───────────────────────────────────────────── */
function Banner() {
  const [index, setIndex] = useState(0);

  // Wallet state
  const [web3, setWeb3]           = useState(null);
  const [account, setAccount]     = useState(null);
  const [balance, setBalance]     = useState("0");
  const [walletOpen, setWalletOpen] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [walletError, setWalletError] = useState("");

  const handleSelect = (selectedIndex) => setIndex(selectedIndex);

  /* ── Fetch balance ── */
  const fetchBalance = useCallback(async (w3, addr) => {
    try {
      const wei = await w3.eth.getBalance(addr);
      setBalance(w3.utils.fromWei(wei, "ether"));
    } catch {
      setBalance("0");
    }
  }, []);

  /* ── Connect MetaMask ── */
  const connectWallet = async () => {
    if (account) {
      // Already connected → open modal
      setWalletOpen(true);
      return;
    }

    if (!window.ethereum) {
      setWalletError("MetaMask not detected. Please install it first.");
      return;
    }

    setConnecting(true);
    setWalletError("");
    try {
      const w3 = new Web3(window.ethereum);
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      const addr = accounts[0];
      setWeb3(w3);
      setAccount(addr);
      await fetchBalance(w3, addr);
      setWalletOpen(true);

      // Listen for account changes
      window.ethereum.on("accountsChanged", (accs) => {
        if (accs.length === 0) {
          setAccount(null);
          setWeb3(null);
          setBalance("0");
          setWalletOpen(false);
        } else {
          setAccount(accs[0]);
          fetchBalance(w3, accs[0]);
        }
      });
    } catch (err) {
      setWalletError(err?.message || "Connection rejected");
    } finally {
      setConnecting(false);
    }
  };

  const refreshBalance = () => {
    if (web3 && account) fetchBalance(web3, account);
  };

  /* ── Shared banner CTAs ── */
  const BannerButtons = () => (
    <div className="btn_main">
      <div className="started_bt active">
        <a href="#">Get A Quote</a>
      </div>
      <div className="buy_bt">
        <a href="#">About Us</a>
      </div>

      {/* ✦ Connect Wallet button */}
      <div
        className={`connect_wallet_bt ${account ? "connected" : ""} ${connecting ? "loading" : ""}`}
        onClick={connectWallet}
        title={account ? `Connected: ${shortenAddr(account)}` : "Connect your ETH wallet"}
      >
        {connecting ? (
          <><span className="btn-spinner" /> Connecting…</>
        ) : account ? (
          <><span className="wallet-dot" />{shortenAddr(account)}</>
        ) : (
          <>⬡ Connect Wallet</>
        )}
      </div>

      {walletError && (
        <p className="wallet_error_msg">{walletError}</p>
      )}
    </div>
  );

  /* ── Slides data ── */
  const slides = [
    {
      title: "Blockchain",
      accent: "Development",
      text: "Build your own blockchain-based platform tailored to your business needs",
    },
    {
      title: "Smart Contract",
      accent: "Solutions",
      text: "Automate and secure your business transactions with smart contracts",
    },
    {
      title: "Tokenization",
      accent: "NFT Solutions",
      text: "Create and manage custom tokens or NFTs for digital assets and trading",
    },
  ];

  return (
    <>
      <div className="banner_section layout_padding">
        <div className="container">
          <Carousel activeIndex={index} onSelect={handleSelect} id="banner_slider">
            {slides.map((slide, i) => (
              <Carousel.Item key={i}>
                <div className="row">
                  <div className="col-md-12">
                    <div className="banner_taital_main">
                      <h1 className="banner_taital">
                        {slide.title}{" "}
                        <span style={{ color: "#02a763" }}>{slide.accent}</span>
                      </h1>
                      <p className="banner_text">{slide.text}</p>
                      <BannerButtons />
                    </div>
                  </div>
                </div>
              </Carousel.Item>
            ))}
          </Carousel>
        </div>
      </div>

      {walletOpen && account && (
        <WalletModal
          onClose={() => setWalletOpen(false)}
          web3={web3}
          account={account}
          balance={balance}
          refreshBalance={refreshBalance}
        />
      )}
    </>
  );
}

export default Banner;