import * as fs from "fs-extra";
import * as path from "path";
import chalk from "chalk";
import { AnalysisResult } from "./types";

export class Reporter {
  static async generateHTMLReport(
    result: AnalysisResult,
    outputDir: string
  ): Promise<string> {
    const htmlContent = this.generateHTMLContent(result);
    const htmlPath = path.join(outputDir, "bundle-analysis.html");

    await fs.ensureDir(outputDir);
    await fs.writeFile(htmlPath, htmlContent);

    return htmlPath;
  }

  static generateConsoleReport(result: AnalysisResult): void {
    console.log(chalk.blue.bold("\n📦 React Native Bundle Analysis\n"));
    console.log(chalk.gray("=".repeat(60)));

    // Bundle Info
    console.log(chalk.yellow.bold("\n📊 Bundle Information:"));
    console.log(`Platform: ${result.bundleInfo.platform}`);
    console.log(`Project Type: ${result.bundleInfo.projectType}`);
    console.log(
      `Bundle Size: ${(result.bundleInfo.size / 1024 / 1024).toFixed(2)} MB`
    );
    console.log(`Total Modules: ${result.bundleInfo.modules}`);

    // Top Packages
    console.log(chalk.yellow.bold("\n📦 Top 15 Packages:"));
    console.log(chalk.gray("-".repeat(80)));
    console.log(
      chalk.white("Package Name".padEnd(35)) +
        chalk.white("Size (MB)".padStart(12)) +
        chalk.white("Files".padStart(8)) +
        chalk.white("Percentage".padStart(12))
    );
    console.log(chalk.gray("-".repeat(80)));

    result.packages.slice(0, 15).forEach((pkg, index) => {
      const sizeMB = (pkg.size / 1024 / 1024).toFixed(2);
      const percentage = pkg.percentage.toFixed(1);
      const color = this.getPackageColor(pkg.category);

      console.log(
        chalk.white(`${index + 1}. ${pkg.name}`.padEnd(35)) +
          (chalk as any)[color](`${sizeMB} MB`.padStart(12)) +
          chalk.white(`${pkg.files}`.padStart(8)) +
          (chalk as any)[color](`${percentage}%`.padStart(12))
      );
    });

    // Top Assets
    if (result.assets.length > 0) {
      console.log(chalk.yellow.bold("\n🎨 Top 10 Assets:"));
      console.log(chalk.gray("-".repeat(60)));
      console.log(
        chalk.white("Asset Name".padEnd(30)) +
          chalk.white("Size (MB)".padStart(12)) +
          chalk.white("Type".padStart(8)) +
          chalk.white("Percentage".padStart(12))
      );
      console.log(chalk.gray("-".repeat(60)));

      result.assets.slice(0, 10).forEach((asset, index) => {
        const sizeMB = (asset.size / 1024 / 1024).toFixed(2);
        const percentage = asset.percentage.toFixed(1);
        const color = this.getAssetColor(asset.category);

        console.log(
          chalk.white(`${index + 1}. ${asset.realName}`.padEnd(30)) +
            (chalk as any)[color](`${sizeMB} MB`.padStart(12)) +
            chalk.white(asset.type.padStart(8)) +
            (chalk as any)[color](`${percentage}%`.padStart(12))
        );
      });
    }

    // Summary
    const totalPackageSize = result.packages.reduce(
      (sum, pkg) => sum + pkg.size,
      0
    );
    const totalAssetSize = result.assets.reduce(
      (sum, asset) => sum + asset.size,
      0
    );

    console.log(chalk.yellow.bold("\n📈 Summary:"));
    console.log(`Total Packages: ${result.packages.length}`);
    console.log(
      `Total Package Size: ${(totalPackageSize / 1024 / 1024).toFixed(2)} MB`
    );
    console.log(`Total Assets: ${result.assets.length}`);
    console.log(
      `Total Asset Size: ${(totalAssetSize / 1024 / 1024).toFixed(2)} MB`
    );
    console.log(
      `Total Bundle Size: ${(result.totalSize / 1024 / 1024).toFixed(2)} MB`
    );

    console.log(chalk.green.bold("\n✅ Analysis complete!"));
  }

  static async generateJSONReport(
    result: AnalysisResult,
    outputDir: string
  ): Promise<string> {
    const jsonPath = path.join(outputDir, "bundle-analysis.json");

    await fs.ensureDir(outputDir);
    await fs.writeFile(jsonPath, JSON.stringify(result, null, 2));

    return jsonPath;
  }

  private static generateHTMLContent(result: AnalysisResult): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>React Native Bundle Analysis</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            padding: 30px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 40px;
            padding-bottom: 20px;
            border-bottom: 3px solid #e0e0e0;
        }
        .header h1 {
            color: #2c3e50;
            margin: 0;
            font-size: 2.5em;
        }
        .header p {
            color: #7f8c8d;
            margin: 10px 0 0 0;
        }
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        .stat-card {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 25px;
            border-radius: 12px;
            text-align: center;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
        }
        .stat-value {
            font-size: 2.5em;
            font-weight: bold;
            margin-bottom: 10px;
        }
        .stat-label {
            font-size: 1.1em;
            opacity: 0.9;
        }
        .chart-container {
            margin: 40px 0;
            background: #fafafa;
            padding: 20px;
            border-radius: 12px;
        }
        .section {
            margin: 40px 0;
        }
        .section h3 {
            color: #2c3e50;
            border-bottom: 2px solid #3498db;
            padding-bottom: 10px;
        }
        .package-item, .asset-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px 20px;
            margin: 8px 0;
            background: #f8f9fa;
            border-radius: 8px;
            border-left: 4px solid #3498db;
            transition: all 0.3s ease;
        }
        .package-item:hover, .asset-item:hover {
            background: #e3f2fd;
            transform: translateX(5px);
        }
        .item-name {
            font-family: 'Monaco', 'Menlo', monospace;
            font-weight: bold;
            color: #2c3e50;
        }
        .item-size {
            font-weight: bold;
            color: #e74c3c;
            font-size: 1.1em;
        }
        .item-percentage {
            color: #27ae60;
            font-weight: bold;
        }
        .item-category {
            background: #ecf0f1;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 0.8em;
            color: #7f8c8d;
        }
        .framework { border-left-color: #e74c3c; }
        .library { border-left-color: #3498db; }
        .utility { border-left-color: #f39c12; }
        .asset { border-left-color: #9b59b6; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📦 React Native Bundle Analysis</h1>
            <p>Generated on ${new Date(result.generatedAt).toLocaleString()}</p>
            <p>Platform: ${result.bundleInfo.platform} | Project: ${
      result.bundleInfo.projectType
    }</p>
        </div>
        
        <div class="stats">
            <div class="stat-card">
                <div class="stat-value">${(
                  result.bundleInfo.size /
                  1024 /
                  1024
                ).toFixed(2)} MB</div>
                <div class="stat-label">Bundle Size</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${result.packages.length}</div>
                <div class="stat-label">Packages</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${result.bundleInfo.modules}</div>
                <div class="stat-label">Modules</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${result.assets.length}</div>
                <div class="stat-label">Assets</div>
            </div>
        </div>
        
        <div class="chart-container">
            <canvas id="packageChart" width="400" height="200"></canvas>
        </div>
        
        <div class="section">
            <h3>📦 Package Analysis</h3>
            ${result.packages
              .slice(0, 25)
              .map((pkg, index) => {
                const sizeMB = (pkg.size / 1024 / 1024).toFixed(2);
                const percentage = pkg.percentage.toFixed(1);
                return `
                <div class="package-item ${pkg.category}">
                    <div>
                        <div class="item-name">${index + 1}. ${pkg.name}</div>
                        <div class="item-category">${pkg.category} • ${
                  pkg.files
                } files</div>
                    </div>
                    <div style="text-align: right;">
                        <div class="item-size">${sizeMB} MB</div>
                        <div class="item-percentage">${percentage}%</div>
                    </div>
                </div>
            `;
              })
              .join("")}
        </div>
        
        ${
          result.assets.length > 0
            ? `
        <div class="section">
            <h3>🎨 Asset Analysis</h3>
            ${result.assets
              .slice(0, 20)
              .map((asset, index) => {
                const sizeMB = (asset.size / 1024 / 1024).toFixed(2);
                const percentage = asset.percentage.toFixed(1);
                return `
                <div class="asset-item ${asset.category}">
                    <div>
                        <div class="item-name">${index + 1}. ${
                  asset.realName
                }</div>
                        <div class="item-category">${asset.category} • ${
                  asset.type
                }</div>
                    </div>
                    <div style="text-align: right;">
                        <div class="item-size">${sizeMB} MB</div>
                        <div class="item-percentage">${percentage}%</div>
                    </div>
                </div>
            `;
              })
              .join("")}
        </div>
        `
            : ""
        }
    </div>
    
    <script>
        const ctx = document.getElementById('packageChart').getContext('2d');
        const packageData = ${JSON.stringify(result.packages.slice(0, 15))};
        
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: packageData.map(pkg => pkg.name),
                datasets: [{
                    data: packageData.map(pkg => pkg.size / 1024 / 1024),
                    backgroundColor: [
                        '#e74c3c', '#3498db', '#f39c12', '#9b59b6',
                        '#1abc9c', '#34495e', '#e67e22', '#8e44ad',
                        '#16a085', '#2c3e50', '#f1c40f', '#e91e63',
                        '#00bcd4', '#4caf50', '#ff9800'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    title: {
                        display: true,
                        text: 'Top 15 Packages by Size (MB)',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    }
                }
            }
        });
    </script>
</body>
</html>`;
  }

  private static getPackageColor(category: string): string {
    switch (category) {
      case "framework":
        return "red";
      case "library":
        return "blue";
      case "utility":
        return "yellow";
      case "asset":
        return "magenta";
      default:
        return "white";
    }
  }

  private static getAssetColor(category: string): string {
    switch (category) {
      case "font":
        return "red";
      case "image":
        return "blue";
      case "icon":
        return "yellow";
      case "other":
        return "gray";
      default:
        return "white";
    }
  }
}
