#!/usr/bin/env node

import { Command } from "commander";
import * as path from "path";
import chalk from "chalk";
import ora from "ora";
import { BundleAnalyzer } from "./analyzer";
import { Reporter } from "./reporter";
import { AnalyzerOptions } from "./types";

const program = new Command();

program
  .name("bundle-analyzer")
  .description(
    "Universal React Native bundle analyzer for both CLI and Expo projects"
  )
  .version("1.0.0");

program
  .option(
    "-p, --platform <platform>",
    "Platform to analyze (android|ios)",
    "android"
  )
  .option("-t, --type <type>", "Project type (expo|cli|auto)", "auto")
  .option("-o, --output <dir>", "Output directory", "./bundle-analysis")
  .option("-f, --format <format>", "Output format (html|json|console)", "html")
  .option("--open", "Open HTML report in browser", false)
  .option("-v, --verbose", "Verbose output", false)
  .action(async (options) => {
    try {
      const projectRoot = process.cwd();
      const analyzer = new BundleAnalyzer(projectRoot);

      const spinner = ora("Analyzing bundle...").start();

      const analysisOptions: AnalyzerOptions = {
        platform: options.platform,
        projectType: options.type,
        outputDir: options.output,
        verbose: options.verbose,
        open: options.open,
        format: options.format,
      };

      const result = await analyzer.analyze(analysisOptions);

      spinner.succeed("Bundle analysis complete!");

      // Generate reports based on format
      if (options.format === "console") {
        Reporter.generateConsoleReport(result);
      } else if (options.format === "json") {
        const jsonPath = await Reporter.generateJSONReport(
          result,
          options.output
        );
        console.log(chalk.green(`\n📄 JSON report generated: ${jsonPath}`));
      } else {
        const htmlPath = await Reporter.generateHTMLReport(
          result,
          options.output
        );
        console.log(chalk.green(`\n🌐 HTML report generated: ${htmlPath}`));

        // HTML 리포트는 항상 자동으로 열기
        const { exec } = await import("child_process");
        const { promisify } = await import("util");
        const execAsync = promisify(exec);

        try {
          await execAsync(`open "${htmlPath}"`);
          console.log(chalk.blue("📱 Opening report in browser..."));
        } catch (error) {
          console.log(
            chalk.yellow(
              "⚠️  Could not open browser automatically. Please open the HTML file manually."
            )
          );
        }
      }

      // Show summary
      console.log(chalk.blue.bold("\n📊 Analysis Summary:"));
      console.log(`Platform: ${result.bundleInfo.platform}`);
      console.log(`Project Type: ${result.bundleInfo.projectType}`);
      console.log(
        `Bundle Size: ${(result.bundleInfo.size / 1024 / 1024).toFixed(2)} MB`
      );
      console.log(`Packages: ${result.packages.length}`);
      console.log(`Assets: ${result.assets.length}`);
    } catch (error) {
      console.error(chalk.red("❌ Error:"), (error as Error).message);
      process.exit(1);
    }
  });

program.parse();
