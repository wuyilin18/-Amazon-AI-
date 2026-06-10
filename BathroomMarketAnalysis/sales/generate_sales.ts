import * as fs from "fs";
import * as path from "path";

const PRODUCTS = [
  { sku: "BT-SHW-01", name: "极奢12寸双功能恒温雨淋花洒", category: "Shower Fixtures", price: 199.99, weight: 0.15 },
  { sku: "BT-SHW-02", name: "智能数显多功能手持花洒套装", category: "Shower Fixtures", price: 89.99, weight: 0.12 },
  { sku: "BT-FAC-03", name: "哑光黑瀑布式单孔冷热水龙头", category: "Bathroom Faucets", price: 59.99, weight: 0.14 },
  { sku: "BT-FAC-04", name: "拉丝金红外感应智能触控龙头", category: "Bathroom Faucets", price: 139.99, weight: 0.08 },
  { sku: "BT-ACC-05", name: "简约太空铝黑色卫浴五件套", category: "Bathroom Accessories", price: 39.99, weight: 0.10 },
  { sku: "BT-MIR-06", name: "智能LED防雾背光浴室圆镜", category: "Bathroom Mirrors", price: 129.99, weight: 0.11 },
  { sku: "BT-TOI-07", name: "全功能即热智能加热马桶一键智控机", category: "Toilets & Bidets", price: 599.99, weight: 0.13 },
  { sku: "BT-ORG-08", name: "水槽下双层防锈伸缩收纳置物架", category: "Bathroom Storage", price: 24.99, weight: 0.07 },
  { sku: "BT-LED-09", name: "智能APP律动卫浴RGB防水氛围灯带", category: "Bathroom Accessories", price: 19.99, weight: 0.05 },
  { sku: "BT-CAB-10", name: "壁挂式实木多格防潮储物浴室柜", category: "Bathroom Storage", price: 169.99, weight: 0.05 }
];

const REGIONS = [
  { name: "华东地区", weight: 0.40 },
  { name: "华南地区", weight: 0.35 },
  { name: "华北地区", weight: 0.15 },
  { name: "西部地区", weight: 0.10 }
];

function getRandomItem(list: any[], weights: number[]): any {
  const r = Math.random();
  let sum = 0;
  for (let i = 0; i < list.length; i++) {
    sum += weights[i];
    if (r <= sum) return list[i];
  }
  return list[list.length - 1];
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatDecimal(val: number): string {
  return val.toFixed(2);
}

function generate() {
  const records: any[] = [];
  const pWeights = PRODUCTS.map(p => p.weight);
  const rNames = REGIONS.map(r => r.name);
  const rWeights = REGIONS.map(r => r.weight);

  const startDate = new Date(2026, 4, 11); // May 11, 2026
  let transactionCounter = 100001;

  for (let i = 0; i < 30; i++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + i);
    const dateStr = currentDate.toISOString().split("T")[0];
    const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6;

    // Daily B2C simulation
    const b2cCount = isWeekend ? getRandomInt(12, 18) : getRandomInt(8, 12);
    for (let b = 0; b < b2cCount; b++) {
      const product = getRandomItem(PRODUCTS, pWeights);
      const region = getRandomItem(rNames, rWeights);
      const qty = getRandomItem([1, 2, 3], [0.85, 0.12, 0.03]);
      const price = product.price;
      const revenue = price * qty;

      records.push({
        transaction_id: `TX-B2C-${transactionCounter++}`,
        date: dateStr,
        sku: product.sku,
        product_name: product.name,
        category: product.category,
        customer_type: "B2C",
        sales_quantity: qty,
        unit_price: formatDecimal(price),
        revenue: formatDecimal(revenue),
        region: region
      });
    }

    // Daily B2B simulation
    const b2bCount = isWeekend ? getRandomItem([0, 1], [0.8, 0.2]) : getRandomInt(1, 2);
    for (let b = 0; b < b2bCount; b++) {
      const product = getRandomItem(PRODUCTS, pWeights);
      const region = getRandomItem(rNames, rWeights);
      const qty = getRandomInt(10, 30);
      const price = parseFloat((product.price * 0.85).toFixed(2)); // 15% discount for bulk B2B
      const revenue = price * qty;

      records.push({
        transaction_id: `TX-B2B-${transactionCounter++}`,
        date: dateStr,
        sku: product.sku,
        product_name: product.name,
        category: product.category,
        customer_type: "B2B",
        sales_quantity: qty,
        unit_price: formatDecimal(price),
        revenue: formatDecimal(revenue),
        region: region
      });
    }
  }

  // Shuffle records
  records.sort(() => Math.random() - 0.5);

  const header = "transaction_id,date,sku,product_name,category,customer_type,sales_quantity,unit_price,revenue,region\n";
  const rows = records.map(r => 
    `${r.transaction_id},${r.date},${r.sku},"${r.product_name}",${r.category},${r.customer_type},${r.sales_quantity},${r.unit_price},${r.revenue},${r.region}`
  ).join("\n");

  const csvContent = header + rows;
  
  const destDir = path.join(process.cwd(), "BathroomMarketAnalysis", "data", "raw");
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  const salesPath = path.join(destDir, "sales_data.csv");
  fs.writeFileSync(salesPath, csvContent, "utf8");
  console.log(`Generated ${records.length} sales data records dynamically inside ${salesPath}`);
}

generate();
