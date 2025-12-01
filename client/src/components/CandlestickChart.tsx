import { ComposedChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface CandlestickChartProps {
  currentPrice: number;
}

export default function CandlestickChart({ currentPrice }: CandlestickChartProps) {
  const data = Array.from({ length: 20 }, (_, i) => {
    let price = currentPrice - (20 - i) * 10;
    const open = price;
    const close = price + (Math.random() - 0.5) * 50;
    const high = Math.max(open, close) + Math.random() * 30;
    const low = Math.min(open, close) - Math.random() * 30;

    return {
      time: `${17 + Math.floor(i / 4)}:${String((i % 4) * 15).padStart(2, '0')}`,
      open: Math.round(open * 100) / 100,
      close: Math.round(close * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      color: close >= open ? '#0ECB81' : '#F6465D',
    };
  });

  const CustomCandlestick = (props: any) => {
    const { x, y, width, height, payload } = props;
    if (!payload) return null;

    const { open, close, high, low, color } = payload;
    const minPrice = Math.min(...data.map(d => d.low));
    const maxPrice = Math.max(...data.map(d => d.high));
    const range = maxPrice - minPrice;

    const yScale = (value: number) => y + height - ((value - minPrice) / range) * height;

    const bodyY = Math.min(yScale(open), yScale(close));
    const bodyH = Math.max(Math.abs(yScale(open) - yScale(close)), 1);

    return (
      <g>
        <line x1={x + width / 2} y1={yScale(high)} x2={x + width / 2} y2={yScale(low)} stroke={color} strokeWidth={1} />
        <rect x={x + width * 0.15} y={bodyY} width={width * 0.7} height={bodyH} fill={color} stroke={color} strokeWidth={1} />
      </g>
    );
  };

  return (
    <div className="w-full h-64 bg-card rounded-lg p-4">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis dataKey="time" stroke="#888" />
          <YAxis stroke="#888" />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
            formatter={(value: any) => typeof value === 'number' ? value.toFixed(2) : value}
          />
          <Bar 
            dataKey="close" 
            shape={<CustomCandlestick />} 
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
