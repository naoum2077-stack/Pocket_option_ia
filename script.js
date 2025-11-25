// Global variables
        let apiKey = 'c121e35625d744839f22b4ba875c47ef';
        let currentData = null;
        
        // Indicator settings for each timeframe
        const timeframeSettings = {
            '1min': {
                ema: [9, 21],
                rsi: 8,
                rsiOB: 75,
                rsiOS: 25,
                stochastic: [8, 3, 3],
                macd: [8, 17, 9],
                atr: 6,
                adx: 14,
                style: 'Fast Scalping'
            },
            '5min': {
                ema: [20, 50],
                rsi: 9,
                stochastic: [9, 3, 3],
                macd: [10, 20, 7],
                atr: 10,
                adx: 14,
                style: 'High Analysis Precision'
            },
            '15min': {
                ema: [20, 50],
                rsi: 12,
                stochastic: [12, 4, 3],
                macd: [12, 24, 8],
                atr: 14,
                adx: 20,
                style: 'Medium Range Analysis'
            },
            '30min': {
                ema: [20, 50],
                rsi: 14,
                stochastic: [14, 3, 3],
                macd: [12, 26, 9],
                atr: 20,
                adx: 20,
                style: 'Medium Range Analysis'
            },
            '45min': {
                ema: [20, 50],
                rsi: 14,
                stochastic: [14, 3, 3],
                macd: [12, 26, 9],
                atr: 20,
                adx: 22,
                style: 'Medium Range Analysis'
            },
            '1h': {
                ema: [20, 50],
                rsi: 14,
                stochastic: [14, 3, 3],
                macd: [12, 26, 9],
                atr: 20,
                adx: 25,
                style: 'Long Range Analysis'
            }
        };

        // Get element by ID
        function $(id) {
            return document.getElementById(id);
        }

        // Update API Key
        function updateApiKey() {
            const input = $('apiKeyInput');
            apiKey = input.value.trim();
            
            if (!apiKey) {
                showError('Please enter a valid API Key');
                return;
            }
            
            showSuccess('API Key saved successfully!');
            localStorage.setItem('twelvedata_api_key', apiKey);
        }

        // Test API Connection
        async function testApiConnection() {
            try {
                console.log('Testing API connection...');
                const response = await fetch(`https://api.twelvedata.com/time_series?symbol=EUR/USD&interval=1min&apikey=${apiKey}&outputsize=5`);
                const data = await response.json();
                
                console.log('API Response:', data);
                
                if (data.status === 'error') {
                    throw new Error(data.message);
                }
                
                showSuccess('✅ Connection to Twelve Data API is working correctly');
                $('apiStatus').innerHTML = '<div class="success-message" style="display: block;">✅ Connected - Data Available</div>';
            } catch (error) {
                console.error('API Test Error:', error);
                showError(`❌ Connection Error: ${error.message}`);
                $('apiStatus').innerHTML = `<div class="error-message" style="display: block;">❌ Error: ${error.message}</div>`;
            }
        }

        // Show error messages
        function showError(message) {
            console.error(message);
            const errorDiv = $('errorMessage');
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
            $('successMessage').style.display = 'none';
            setTimeout(() => errorDiv.style.display = 'none', 5000);
        }

        // Show success messages
        function showSuccess(message) {
            console.log(message);
            const successDiv = $('successMessage');
            successDiv.textContent = message;
            successDiv.style.display = 'block';
            $('errorMessage').style.display = 'none';
            setTimeout(() => successDiv.style.display = 'none', 3000);
        }

        // Fetch market data from Twelve Data API
        async function fetchMarketData(symbol, interval, outputsize = 500) {
            try {
                console.log(`Fetching data for ${symbol} ${interval}...`);
                const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(symbol)}&interval=${interval}&apikey=${apiKey}&outputsize=${outputsize}`;
                console.log('API URL:', url);
                
                const response = await fetch(url);
                const data = await response.json();
                
                console.log('Full API Response:', data);
                
                if (data.status === 'error') {
                    throw new Error(data.message);
                }
                
                if (!data.values || data.values.length === 0) {
                    throw new Error('No data found for the selected symbol');
                }
                
                return data;
            } catch (error) {
                console.error('Fetch Error:', error);
                throw new Error(`Error fetching data: ${error.message}`);
            }
        }

        // Calculate technical indicators
        function calculateTechnicalIndicators(data, settings) {
            const values = data.values || [];
            const closes = values.map(v => parseFloat(v.close)).reverse();
            const highs = values.map(v => parseFloat(v.high)).reverse();
            const lows = values.map(v => parseFloat(v.low)).reverse();
            
            const indicators = {};
            
            // Calculate EMA
            indicators.emaFast = calculateEMA(closes, settings.ema[0]);
            indicators.emaSlow = calculateEMA(closes, settings.ema[1]);
            
            // Calculate RSI
            indicators.rsi = calculateRSI(closes, settings.rsi);
            
            // Calculate Stochastic
            indicators.stoch = calculateStochastic(highs, lows, closes, settings.stochastic[0], settings.stochastic[1], settings.stochastic[2]);
            
            // Calculate ATR
            indicators.atr = calculateATR(highs, lows, closes, settings.atr);
            
            // Calculate ADX
            indicators.adx = calculateADX(highs, lows, closes, settings.adx);

            // Calculate MACD
            indicators.macd = calculateMACD(closes, settings.macd[0], settings.macd[1], settings.macd[2]);
            
            return indicators;
        }

        // Calculate EMA
        function calculateEMA(prices, period) {
            if (prices.length < period) return [];
            
            const multiplier = 2 / (period + 1);
            let ema = [];
            
            // Calculate the initial SMA
            const initialSma = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
            ema.push(initialSma);

            for (let i = period; i < prices.length; i++) {
                const newEma = (prices[i] * multiplier) + (ema[ema.length - 1] * (1 - multiplier));
                ema.push(newEma);
            }
            
            return ema;
        }

        // Calculate RSI
        function calculateRSI(prices, period = 14) {
            if (prices.length < period + 1) {
                return [50]; // Default value
            }
            
            let gains = 0;
            let losses = 0;
            const rsiValues = [];

            for (let i = 1; i <= period; i++) {
                const change = prices[i] - prices[i-1];
                if (change > 0) {
                    gains += change;
                } else {
                    losses += Math.abs(change);
                }
            }

            let avgGain = gains / period;
            let avgLoss = losses / period;

            for (let i = period + 1; i < prices.length; i++) {
                const change = prices[i] - prices[i-1];
                
                avgGain = ((avgGain * (period - 1)) + (change > 0 ? change : 0)) / period;
                avgLoss = ((avgLoss * (period - 1)) + (change < 0 ? Math.abs(change) : 0)) / period;
                
                if (avgLoss === 0) {
                    rsiValues.push(100);
                } else {
                    const rs = avgGain / avgLoss;
                    const rsi = 100 - (100 / (1 + rs));
                    rsiValues.push(rsi);
                }
            }
            
            return rsiValues.length > 0 ? [rsiValues[rsiValues.length - 1]] : [50];
        }

        // Calculate Stochastic
        function calculateStochastic(highs, lows, closes, kPeriod, dPeriod, slowing) {
            if (highs.length < kPeriod) {
                return [50]; // Default value
            }
            
            const stochK = [];
            
            for (let i = kPeriod - 1; i < closes.length; i++) {
                const periodHighs = highs.slice(i - kPeriod + 1, i + 1);
                const periodLows = lows.slice(i - kPeriod + 1, i + 1);
                const highestHigh = Math.max(...periodHighs);
                const lowestLow = Math.min(...periodLows);
                
                if (highestHigh === lowestLow) {
                    stochK.push(50);
                } else {
                    const stoch = ((closes[i] - lowestLow) / (highestHigh - lowestLow)) * 100;
                    stochK.push(stoch);
                }
            }

            const smoothedK = [];
            for (let i = slowing - 1; i < stochK.length; i++) {
                const sum = stochK.slice(i - slowing + 1, i + 1).reduce((a, b) => a + b, 0);
                smoothedK.push(sum / slowing);
            }
            
            const stochD = [];
            for (let i = dPeriod - 1; i < smoothedK.length; i++) {
                const sum = smoothedK.slice(i - dPeriod + 1, i + 1).reduce((a, b) => a + b, 0);
                stochD.push(sum / dPeriod);
            }
            
            return stochD.length > 0 ? [stochD[stochD.length - 1]] : [50];
        }

        // Calculate MACD
        function calculateMACD(prices, fastPeriod, slowPeriod, signalPeriod) {
            if (prices.length < slowPeriod) return null;

            const fastEMA = calculateEMA(prices, fastPeriod);
            const slowEMA = calculateEMA(prices, slowPeriod);
            
            const macdLine = [];
            const startOffset = slowPeriod - fastPeriod;
            for(let i = 0; i < slowEMA.length; i++) {
                macdLine.push(fastEMA[i + startOffset] - slowEMA[i]);
            }

            const signalLine = calculateEMA(macdLine, signalPeriod);
            const histogram = [];
            const signalOffset = macdLine.length - signalLine.length;

            for(let i = 0; i < signalLine.length; i++) {
                histogram.push(macdLine[i + signalOffset] - signalLine[i]);
            }

            return {
                macdLine: macdLine.slice(-2),
                signalLine: signalLine.slice(-2),
                histogram: histogram.slice(-2)
            };
        }

        // Calculate ATR
        function calculateATR(highs, lows, closes, period = 14) {
             if (highs.length < period) return 0;
            
            const trueRanges = [];
            trueRanges.push(highs[0] - lows[0]);

            for (let i = 1; i < highs.length; i++) {
                const tr = Math.max(
                    highs[i] - lows[i],
                    Math.abs(highs[i] - closes[i - 1]),
                    Math.abs(lows[i] - closes[i - 1])
                );
                trueRanges.push(tr);
            }
            
            let atr = trueRanges.slice(0, period).reduce((a, b) => a + b, 0) / period;
            
            for (let i = period; i < trueRanges.length; i++) {
                atr = ((atr * (period - 1)) + trueRanges[i]) / period;
            }
            
            return atr;
        }

        // Calculate ADX
        function calculateADX(highs, lows, closes, period = 14) {
            if (closes.length < 2 * period) return 20;

            let plusDM = [];
            let minusDM = [];

            for (let i = 1; i < highs.length; i++) {
                const upMove = highs[i] - highs[i-1];
                const downMove = lows[i-1] - lows[i];
                plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
                minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
            }

            const tr = [];
            for (let i = 1; i < highs.length; i++) {
                tr.push(Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i-1]), Math.abs(lows[i] - closes[i-1])));
            }

            const wilderSmooth = (data, p) => {
                let smoothed = [data.slice(0, p).reduce((a, b) => a + b, 0)];
                for (let i = p; i < data.length; i++) {
                    smoothed.push(smoothed[smoothed.length-1] - (smoothed[smoothed.length-1]/p) + data[i]);
                }
                return smoothed;
            };

            const smoothedTR = wilderSmooth(tr, period);
            const smoothedPlusDM = wilderSmooth(plusDM, period);
            const smoothedMinusDM = wilderSmooth(minusDM, period);

            const plusDI = [];
            const minusDI = [];
            for(let i=0; i<smoothedTR.length; i++){
                plusDI.push((smoothedPlusDM[i] / smoothedTR[i]) * 100);
                minusDI.push((smoothedMinusDM[i] / smoothedTR[i]) * 100);
            }
            
            const dx = [];
            for (let i = 0; i < plusDI.length; i++) {
                dx.push(Math.abs(plusDI[i] - minusDI[i]) / (plusDI[i] + minusDI[i]) * 100);
            }

            const adxValues = calculateEMA(dx, period);
            return adxValues.length > 0 ? adxValues[adxValues.length - 1] : 20;
        }

        // Analyze candlestick patterns
        function analyzeCandlestickPattern(data) {
            if (!data.values || data.values.length < 2) return { pattern: 'Insufficient Data', strength: 0 };
            
            const recent = data.values.slice(0, 5);
            const patterns = [];
            
            for (let i = 1; i < Math.min(recent.length - 1, 4); i++) {
                const curr = recent[i];
                const prev = recent[i - 1];
                
                const bodySize = Math.abs(parseFloat(curr.close) - parseFloat(curr.open));
                const upperShadow = parseFloat(curr.high) - Math.max(parseFloat(curr.open), parseFloat(curr.close));
                const lowerShadow = Math.min(parseFloat(curr.open), parseFloat(curr.close)) - parseFloat(curr.low);
                const totalSize = bodySize + upperShadow + lowerShadow;
                
                // Skip if total size is zero (no movement)
                if (totalSize === 0) continue;
                
                const upperRatio = upperShadow / totalSize;
                const lowerRatio = lowerShadow / totalSize;
                const bodyRatio = bodySize / totalSize;
                
                if (bodyRatio > 0.7) {
                    if (parseFloat(curr.close) > parseFloat(curr.open)) {
                        patterns.push({ type: 'Strong Bullish Candle', strength: 3 });
                    } else {
                        patterns.push({ type: 'Strong Bearish Candle', strength: -3 });
                    }
                } else if (upperRatio > 0.6) {
                    patterns.push({ type: 'Shooting Star', strength: -2 });
                } else if (lowerRatio > 0.6) {
                    patterns.push({ type: 'Hammer', strength: 2 });
                } else {
                    patterns.push({ type: 'Doji', strength: 0 });
                }
            }
            
            if (patterns.length === 0) return { pattern: 'Neutral', strength: 0 };
            
            const totalStrength = patterns.reduce((sum, p) => sum + p.strength, 0) / patterns.length;
            const dominantPattern = patterns.reduce((prev, current) => 
                (Math.abs(current.strength) > Math.abs(prev.strength)) ? current : prev
            );
            
            return {
                pattern: dominantPattern ? dominantPattern.type : 'Neutral',
                strength: totalStrength || 0
            };
        }

        // Find supply and demand zones
        function findSupplyDemandZones(data) {
            if (!data.values || data.values.length < 20) return [];
            
            const values = data.values.slice(0, 50);
            const zones = [];
            
            for (let i = 5; i < values.length - 5; i++) {
                const current = values[i];
                const prev5 = values.slice(Math.max(0, i - 5), i);
                const next5 = values.slice(i + 1, Math.min(values.length, i + 6));
                
                const currentHigh = parseFloat(current.high);
                const currentLow = parseFloat(current.low);
                
                // Supply zone (Resistance)
                const isSupply = prev5.every(v => parseFloat(v.high) <= currentHigh) &&
                    next5.every(v => parseFloat(v.high) <= currentHigh);
                
                if (isSupply) {
                    zones.push({
                        type: 'Supply Zone',
                        price: currentHigh,
                        strength: 'Strong',
                        index: i
                    });
                }
                
                // Demand zone (Support)
                const isDemand = prev5.every(v => parseFloat(v.low) >= currentLow) &&
                    next5.every(v => parseFloat(v.low) >= currentLow);
                
                if (isDemand) {
                    zones.push({
                        type: 'Demand Zone',
                        price: currentLow,
                        strength: 'Strong',
                        index: i
                    });
                }
            }
            
            return zones.slice(0, 5); // Top 5 zones
        }

        // Find liquidity points
        function findLiquidityPoints(data) {
            if (!data.values || data.values.length < 20) return [];
            
            const values = data.values.slice(0, 30);
            const points = [];
            
            // Find peaks and troughs
            for (let i = 2; i < values.length - 2; i++) {
                const prev2 = values.slice(Math.max(0, i - 2), i);
                const next2 = values.slice(i + 1, Math.min(values.length, i + 3));
                
                const high = parseFloat(values[i].high);
                const low = parseFloat(values[i].low);
                
                // Liquidity peak
                const isLiquidityHigh = prev2.every(v => parseFloat(v.high) <= high) &&
                    next2.every(v => parseFloat(v.high) <= high);
                
                if (isLiquidityHigh) {
                    points.push({
                        type: 'Liquidity Peak',
                        price: high,
                        strength: 'High',
                        index: i
                    });
                }
                
                // Liquidity trough
                const isLiquidityLow = prev2.every(v => parseFloat(v.low) >= low) &&
                    next2.every(v => parseFloat(v.low) >= low);
                
                if (isLiquidityLow) {
                    points.push({
                        type: 'Liquidity Trough',
                        price: low,
                        strength: 'High',
                        index: i
                    });
                }
            }
            
            return points.slice(0, 4);
        }

        // Generate AI recommendation
        function generateAIRecommendation(data, indicators, candlestick, zones, liquidity, settings) {
            let bullishSignals = 0;
            let bearishSignals = 0;
            let confidence = 0;
            const reasons = [];
            
            // EMA analysis
            const emaCurrent = indicators.emaFast[indicators.emaFast.length - 1];
            const emaPrev = indicators.emaFast[indicators.emaFast.length - 2];
            const emaSlowCurrent = indicators.emaSlow[indicators.emaSlow.length - 1];
            const emaSlowPrev = indicators.emaSlow[indicators.emaSlow.length - 2];
            
            if (emaCurrent > emaSlowCurrent && emaPrev <= emaSlowPrev) {
                bullishSignals += 2;
                reasons.push('Positive EMA crossover');
            } else if (emaCurrent < emaSlowCurrent && emaPrev >= emaSlowPrev) {
                bearishSignals += 2;
                reasons.push('Negative EMA crossover');
            } else if (emaCurrent > emaSlowCurrent) {
                bullishSignals += 1;
                reasons.push('Price above EMAs');
            } else if (emaCurrent < emaSlowCurrent) {
                bearishSignals += 1;
                reasons.push('Price below EMAs');
            }
            
            // RSI analysis
            const rsi = indicators.rsi[0];
            if (rsi < settings.rsiOS) {
                bullishSignals += 1.5;
                reasons.push('RSI in oversold territory');
            } else if (rsi > settings.rsiOB) {
                bearishSignals += 1.5;
                reasons.push('RSI in overbought territory');
            }
            
            // Stochastic analysis
            const stoch = indicators.stoch[0];
            if (stoch < 20) {
                bullishSignals += 1;
                reasons.push('Stochastic in oversold territory');
            } else if (stoch > 80) {
                bearishSignals += 1;
                reasons.push('Stochastic in overbought territory');
            }
            
            // MACD Analysis
            if (indicators.macd && indicators.macd.histogram.length >= 2) {
                const macdHistCurrent = indicators.macd.histogram[1];
                const macdHistPrev = indicators.macd.histogram[0];
                if (macdHistCurrent > 0 && macdHistPrev <= 0) {
                    bullishSignals += 2;
                    reasons.push('MACD crossed above zero line');
                } else if (macdHistCurrent < 0 && macdHistPrev >= 0) {
                    bearishSignals += 2;
                    reasons.push('MACD crossed below zero line');
                }

                const macdLineCurrent = indicators.macd.macdLine[1];
                const signalLineCurrent = indicators.macd.signalLine[1];
                const macdLinePrev = indicators.macd.macdLine[0];
                const signalLinePrev = indicators.macd.signalLine[0];
                if(macdLineCurrent > signalLineCurrent && macdLinePrev <= signalLinePrev) {
                    bullishSignals += 2.5;
                    reasons.push('MACD line bullish crossover');
                } else if (macdLineCurrent < signalLineCurrent && macdLinePrev >= signalLinePrev) {
                    bearishSignals += 2.5;
                    reasons.push('MACD line bearish crossover');
                }
            }


            // Candlestick analysis
            if (candlestick.strength > 0) {
                bullishSignals += candlestick.strength;
                reasons.push(`Bullish candlestick pattern: ${candlestick.pattern}`);
            } else if (candlestick.strength < 0) {
                bearishSignals += Math.abs(candlestick.strength);
                reasons.push(`Bearish candlestick pattern: ${candlestick.pattern}`);
            }
            
            // ADX analysis
            const adx = indicators.adx;
            if (adx > 25) {
                confidence += 15;
                reasons.push('Strong trend (High ADX)');
            } else if (adx < 20) {
                confidence -= 10;
                reasons.push('Weak trend (Low ADX)');
            }
            
            // Supply/Demand zone analysis
            const lastPrice = parseFloat(data.values[data.values.length-1].close);
            const nearbyDemand = zones.filter(z => z.type === 'Demand Zone' && Math.abs(z.price - lastPrice) / lastPrice < 0.005);
            const nearbySupply = zones.filter(z => z.type === 'Supply Zone' && Math.abs(z.price - lastPrice) / lastPrice < 0.005);
            
            if (nearbyDemand.length > 0) {
                bullishSignals += 2;
                reasons.push('Near strong demand zone');
            }
            if (nearbySupply.length > 0) {
                bearishSignals += 2;
                reasons.push('Near strong supply zone');
            }
            
            // Determine final result
            const totalSignals = Math.abs(bullishSignals) + Math.abs(bearishSignals);
            confidence = Math.min(95, Math.max(5, (Math.abs(bullishSignals - bearishSignals) / Math.max(totalSignals, 1)) * 60 + 40));
            
            let direction, recommendation, probability;
            
            if (bullishSignals > bearishSignals) {
                direction = 'Upward';
                recommendation = 'Buy';
                probability = confidence;
            } else if (bearishSignals > bullishSignals) {
                direction = 'Downward';
                recommendation = 'Sell';
                probability = confidence;
            } else {
                direction = 'Neutral';
                recommendation = 'Wait';
                probability = 50;
            }
            
            return {
                direction,
                recommendation,
                probability: Math.round(probability),
                reasons: reasons.slice(0, 5),
                confidence: Math.round(confidence)
            };
        }

        // Draw chart
        function drawChart(data, indicators, settings) {
             if (!data.values) return;
            
            const values = data.values.slice(-200); // Last 200 candles
            const dates = values.map(v => v.datetime);
            const opens = values.map(v => parseFloat(v.open));
            const highs = values.map(v => parseFloat(v.high));
            const lows = values.map(v => parseFloat(v.low));
            const closes = values.map(v => parseFloat(v.close));
            
            // Create candlestick chart
            const candlestickTrace = {
                x: dates,
                open: opens,
                high: highs,
                low: lows,
                close: closes,
                type: 'candlestick',
                name: 'Prices',
                increasing: { line: { color: '#43e97b' } },
                decreasing: { line: { color: '#fa709a' } }
            };
            
            // Add EMAs
            const emaFastTrace = {
                x: dates,
                y: indicators.emaFast.slice(-values.length),
                type: 'scatter',
                mode: 'lines',
                name: `EMA ${settings.ema[0]}`,
                line: { color: '#667eea', width: 2 }
            };
            
            const emaSlowTrace = {
                x: dates,
                y: indicators.emaSlow.slice(-values.length),
                type: 'scatter',
                mode: 'lines',
                name: `EMA ${settings.ema[1]}`,
                line: { color: '#764ba2', width: 2 }
            };
            
            const layout = {
                title: {
                    text: `Technical Analysis - ${$('symbolSelect').value} (${settings.style})`,
                    font: { color: '#ffffff', size: 20 }
                },
                plot_bgcolor: 'rgba(0,0,0,0.2)',
                paper_bgcolor: 'rgba(0,0,0,0)',
                font: { color: '#ffffff' },
                xaxis: { 
                    rangeslider: {
                        visible: false
                    },
                    gridcolor: 'rgba(255,255,255,0.1)',
                    color: '#ffffff',
                    title: 'Time'
                },
                yaxis: { 
                    gridcolor: 'rgba(255,255,255,0.1)',
                    color: '#ffffff',
                    title: 'Price'
                },
                legend: {
                    x: 0,
                    y: 1,
                    bgcolor: 'rgba(0,0,0,0.5)',
                    bordercolor: 'rgba(255,255,255,0.2)',
                    borderwidth: 1
                }
            };
            
            const config = {
                responsive: true,
                displayModeBar: true,
                modeBarButtonsToRemove: ['pan2d', 'lasso2d', 'select2d'],
                displaylogo: false
            };
            
            Plotly.newPlot('chart', [candlestickTrace, emaFastTrace, emaSlowTrace], layout, config);
        }

        // Display indicators
        function displayIndicators(indicators, settings) {
            const grid = $('indicatorsGrid');
            
            const indicatorCards = [
                { name: 'Fast EMA', value: `EMA ${settings.ema[0]}: ${indicators.emaFast.slice(-1)[0].toFixed(5)}` },
                { name: 'Slow EMA', value: `EMA ${settings.ema[1]}: ${indicators.emaSlow.slice(-1)[0].toFixed(5)}` },
                { name: 'RSI', value: indicators.rsi[0].toFixed(2) },
                { name: 'Stochastic', value: indicators.stoch[0].toFixed(2) },
                { name: 'ATR', value: indicators.atr.toFixed(5) },
                { name: 'ADX', value: indicators.adx.toFixed(2) }
            ];

            if (indicators.macd && indicators.macd.histogram.length > 0) {
                 indicatorCards.push({ name: 'MACD Hist', value: indicators.macd.histogram.slice(-1)[0].toFixed(5) });
            }
            
            grid.innerHTML = indicatorCards.map(card => `
                <div class="indicator-card">
                    <h4>${card.name}</h4>
                    <div class="indicator-value">${card.value}</div>
                </div>
            `).join('');
        }

        // Display recommendation
        function displayRecommendation(recommendation) {
            const recDiv = $('recommendation');
            
            let className = 'neutral';
            if (recommendation.direction === 'Upward') className = 'bullish';
            if (recommendation.direction === 'Downward') className = 'bearish';
            
            const emoji = recommendation.direction === 'Upward' ? '🚀' : 
                         recommendation.direction === 'Downward' ? '📉' : '⏸️';
            
            recDiv.className = `recommendation ${className}`;
            recDiv.innerHTML = `
                <h2>${emoji} Recommendation: ${recommendation.recommendation}</h2>
                <p style="font-size: 1.2em; margin: 10px 0;">Expected Direction: <strong>${recommendation.direction}</strong></p>
                <div class="confidence-bar">
                    <div class="confidence-fill" style="width: 0%;"></div>
                </div>
                <p><strong>Confidence Level: ${recommendation.confidence}%</strong></p>
                <div style="margin-top: 15px; text-align: left;">
                    <h4>Reasons for Recommendation:</h4>
                    <ul style="text-align: left; padding-left: 20px;">
                        ${recommendation.reasons.map(reason => `<li>${reason}</li>`).join('')}
                    </ul>
                </div>
            `;
            
            // Gradual appearance effect
            setTimeout(() => {
                const fill = recDiv.querySelector('.confidence-fill');
                fill.style.width = recommendation.confidence + '%';
            }, 100);
        }

        // Clear chart
        function clearChart() {
            Plotly.purge('chart');
            $('recommendation').className = 'recommendation';
            $('recommendation').innerHTML = `
                <h2>🎯 Ready for Analysis</h2>
                <p>Select a symbol and timeframe, then click "Advanced Analysis"</p>
            `;
            $('indicatorsGrid').innerHTML = '';
        }

        // Main analysis function
        async function analyzeSymbol() {
            const symbol = $('symbolSelect').value;
            const timeframe = $('timeframeSelect').value;
            const settings = timeframeSettings[timeframe];
            
            console.log(`Starting analysis for ${symbol} on ${timeframe}`);
            
            if (!apiKey) {
                showError('Please enter an API Key first');
                return;
            }
            
            // Show loading state
            $('loading').style.display = 'block';
            $('analyzeBtn').disabled = true;
            $('errorMessage').style.display = 'none';
            
            try {
                // Fetch data
                const data = await fetchMarketData(symbol, timeframe, 500);
                currentData = data;
                console.log('Data received:', data.values?.length, 'values');
                
                // Calculate indicators
                const indicators = calculateTechnicalIndicators(data, settings);
                console.log('Indicators calculated', indicators);
                
                // Analyze candlesticks
                const candlestick = analyzeCandlestickPattern(data);
                console.log('Candlestick analysis:', candlestick);
                
                // Find supply/demand zones
                const zones = findSupplyDemandZones(data);
                console.log('Supply/Demand zones:', zones);
                
                // Find liquidity points
                const liquidity = findLiquidityPoints(data);
                console.log('Liquidity points:', liquidity);
                
                // Generate AI recommendation
                const recommendation = generateAIRecommendation(data, indicators, candlestick, zones, liquidity, settings);
                console.log('Recommendation:', recommendation);
                
                // Display results
                drawChart(data, indicators, settings);
                displayIndicators(indicators, settings);
                displayRecommendation(recommendation);
                
                showSuccess(`Successfully analyzed ${symbol}!`);
                
            } catch (error) {
                console.error('Analysis error:', error);
                showError(error.message);
            } finally {
                $('loading').style.display = 'none';
                $('analyzeBtn').disabled = false;
            }
        }

        // Refresh data
        function refreshData() {
            if (currentData) {
                showSuccess('Refreshing data...');
                analyzeSymbol();
            } else {
                showError('No data to refresh');
            }
        }

        // Set up event listeners
        function setupEventListeners() {
            $('saveApiKeyBtn').addEventListener('click', updateApiKey);
            $('testApiBtn').addEventListener('click', testApiConnection);
            $('analyzeBtn').addEventListener('click', analyzeSymbol);
            $('clearBtn').addEventListener('click', clearChart);
            $('refreshBtn').addEventListener('click', refreshData);
            
            // Clear recommendation when symbol changes
            $('symbolSelect').addEventListener('change', function() {
                clearChart();
            });
            
            // Clear recommendation when timeframe changes
            $('timeframeSelect').addEventListener('change', function() {
                clearChart();
            });
            
            // Update API Key from local storage
            const savedApiKey = localStorage.getItem('twelvedata_api_key');
            if (savedApiKey) {
                $('apiKeyInput').value = savedApiKey;
                apiKey = savedApiKey;
            }
        }

        // Page load
        window.onload = function() {
            console.log('Page loaded, setting up event listeners...');
            setupEventListeners();
            testApiConnection();
        };