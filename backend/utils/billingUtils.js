const assertPaise = (value) => {
  const amount = Number(value);

  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error("Invalid monetary amount");
  }

  return amount;
};

const toPaise = (rupees) => {
  const value = String(rupees).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    throw new Error("Invalid rupee amount");
  }

  const [whole, decimal = ""] = value.split(".");

  return assertPaise(
    Number(whole) * 100 + Number(decimal.padEnd(2, "0"))
  );
};

const toRupees = (paise) => {
  return (assertPaise(paise) / 100).toFixed(2);
};

const calculateBill = ({ subtotal, taxRateBps, discount = 0 }) => {
  subtotal = assertPaise(subtotal);
  discount = assertPaise(discount);

  if (!Number.isInteger(taxRateBps) || taxRateBps < 0 || taxRateBps > 10000) {
    throw new Error("Invalid tax rate");
  }

  if (discount > subtotal) {
    throw new Error("Invalid discount");
  }

  const taxableAmount = subtotal - discount;
  const tax = Math.round(assertPaise(taxableAmount * taxRateBps) / 10000);
  const grandTotal = assertPaise(taxableAmount + tax);

  return {
    subtotal,
    tax,
    discount,
    grandTotal,
    paidAmount: 0,
    remainingAmount: grandTotal,
  };
};

const splitEqually = (total, guestCount) => {
  total = assertPaise(total);

  if (!Number.isInteger(guestCount) || guestCount < 1) {
    throw new Error("Invalid guest count");
  }

  const base = Math.floor(total / guestCount);
  const remainder = total % guestCount;

  return Array.from(
    { length: guestCount },
    (_, index) => base + (index < remainder ? 1 : 0)
  );
};

const allocateProportionally = (amount, weights) => {
  amount = assertPaise(amount);
  const validWeights = weights.map(assertPaise);

  const totalWeight = validWeights.reduce(
    (sum, weight) => sum + BigInt(weight),
    0n
  );

  if (totalWeight === 0n) {
    if (amount === 0) {
      return weights.map(() => 0);
    }

    throw new Error("Invalid allocation weights");
  }

  const allocations = validWeights.map((weight, index) => {
    const numerator = BigInt(amount) * BigInt(weight);

    return {
      index,
      share: Number(numerator / totalWeight),
      remainder: numerator % totalWeight,
    };
  });

  const remaining =
    amount - allocations.reduce((sum, item) => sum + item.share, 0);

  allocations.sort((a, b) => {
    if (a.remainder === b.remainder) {
      return a.index - b.index;
    }

    return a.remainder > b.remainder ? -1 : 1;
  });

  for (let i = 0; i < remaining; i++) {
    allocations[i].share++;
  }

  return allocations
    .sort((a, b) => a.index - b.index)
    .map((item) => item.share);
};

module.exports = {
  assertPaise,
  toPaise,
  toRupees,
  calculateBill,
  splitEqually,
  allocateProportionally,
};
