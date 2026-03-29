import { useCallback, useEffect, useState } from "react";

export function useCurrencies() {
  const [currencies, setCurrencies] = useState([]);
  const [rateCache, setRateCache] = useState({});

  useEffect(() => {
    fetch("https://restcountries.com/v3.1/all?fields=name,currencies")
      .then((r) => r.json())
      .then((data) => {
        const map = {};
        data.forEach((c) => {
          if (c.currencies) {
            Object.entries(c.currencies).forEach(([code, info]) => {
              if (!map[code]) {
                map[code] = {
                  code,
                  name: info.name,
                  symbol: info.symbol || code,
                  country: c.name.common,
                };
              }
            });
          }
        });
        setCurrencies(Object.values(map).sort((a, b) => a.code.localeCompare(b.code)));
      })
      .catch(() =>
        setCurrencies([
          { code: "USD", name: "US Dollar", symbol: "$", country: "United States" },
          { code: "INR", name: "Indian Rupee", symbol: "₹", country: "India" },
          { code: "EUR", name: "Euro", symbol: "€", country: "Europe" },
          { code: "GBP", name: "British Pound", symbol: "£", country: "UK" },
          { code: "JPY", name: "Japanese Yen", symbol: "¥", country: "Japan" },
          { code: "AUD", name: "Australian Dollar", symbol: "A$", country: "Australia" },
          { code: "CAD", name: "Canadian Dollar", symbol: "C$", country: "Canada" },
          { code: "SGD", name: "Singapore Dollar", symbol: "S$", country: "Singapore" },
          { code: "AED", name: "UAE Dirham", symbol: "د.إ", country: "UAE" },
        ]),
      );
  }, []);

  const convert = useCallback(
    async (amount, from, to) => {
      if (from === to || !amount) return parseFloat(amount) || 0;
      const key = from;
      let rates = rateCache[key];
      if (!rates) {
        try {
          const r = await fetch(`https://api.exchangerate-api.com/v4/latest/${from}`);
          const d = await r.json();
          rates = d.rates;
          setRateCache((p) => ({ ...p, [key]: rates }));
        } catch {
          return parseFloat(amount) || 0;
        }
      }
      return rates[to] ? +(parseFloat(amount) * rates[to]).toFixed(2) : parseFloat(amount);
    },
    [rateCache],
  );

  return { currencies, convert };
}
