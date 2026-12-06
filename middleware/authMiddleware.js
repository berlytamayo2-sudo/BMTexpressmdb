const crypto = require("crypto");

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getTokenSecret() {
    return process.env.JWT_SECRET || process.env.MONGO_URI || "bmtexpress-dev-secret";
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${derivedKey}`;
}

function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(":")) {
        return false;
    }
    const [salt, keyHex] = storedHash.split(":");
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) {
        return false;
    }
    return crypto.timingSafeEqual(derived, keyBuf);
}

function createAuthToken(user) {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(
        JSON.stringify({
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
            exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS
        })
    ).toString("base64url");
    const signature = crypto
        .createHmac("sha256", getTokenSecret())
        .update(`${header}.${payload}`)
        .digest("base64url");
    return `${header}.${payload}.${signature}`;
}

function verifyAuthToken(token) {
    if (!token || typeof token !== "string") {
        return null;
    }
    const parts = token.split(".");
    if (parts.length !== 3) {
        return null;
    }
    const [header, payload, signature] = parts;
    const expected = crypto
        .createHmac("sha256", getTokenSecret())
        .update(`${header}.${payload}`)
        .digest("base64url");

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
    }

    try {
        const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
            return null;
        }
        return decoded;
    } catch {
        return null;
    }
}

const protect = (req, res, next) => {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Authentication required. Please log in."
        });
    }

    const token = authHeader.slice(7).trim();
    const decoded = verifyAuthToken(token);
    if (!decoded) {
        return res.status(401).json({
            message: "Invalid or expired session. Please log in again."
        });
    }

    req.user = decoded;
    next();
};

module.exports = {
    hashPassword,
    verifyPassword,
    createAuthToken,
    verifyAuthToken,
    protect
};
