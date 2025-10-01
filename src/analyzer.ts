import * as fs from "fs-extra";
import * as path from "path";
import { SourceMapConsumer } from "source-map";
import {
  BundleInfo,
  PackageInfo,
  AssetInfo,
  AnalysisResult,
  AnalyzerOptions,
} from "./types";
import { ProjectDetectorImpl } from "./detectors";

export class BundleAnalyzer {
  private projectRoot: string;
  private detector: ProjectDetectorImpl;

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot;
    this.detector = new ProjectDetectorImpl(projectRoot);
  }

  async analyze(options: AnalyzerOptions): Promise<AnalysisResult> {
    const projectType =
      options.projectType === "auto"
        ? this.detector.getProjectType()
        : options.projectType || "auto";

    if (projectType === "auto") {
      throw new Error(
        "Could not auto-detect project type. Please specify --expo or --cli"
      );
    }

    const bundlePath = this.detector.getBundlePath(options.platform);
    const sourceMapPath = this.detector.getSourceMapPath(options.platform);

    const bundleInfo: BundleInfo = {
      platform: options.platform,
      bundlePath,
      sourceMapPath,
      size: (await fs.stat(bundlePath)).size,
      modules: 0,
      projectType,
    };

    // Analyze packages from source map
    const packages = await this.analyzePackages(sourceMapPath);
    bundleInfo.modules = packages.reduce((sum, pkg) => sum + pkg.files, 0);

    // Analyze assets
    const assets = await this.analyzeAssets(options.platform, projectType);

    const totalSize = bundleInfo.size;

    return {
      bundleInfo,
      packages,
      assets,
      totalSize,
      generatedAt: new Date().toISOString(),
      projectPath: this.projectRoot,
    };
  }

  private async analyzePackages(sourceMapPath: string): Promise<PackageInfo[]> {
    const sourceMapContent = await fs.readFile(sourceMapPath, "utf8");
    const sourceMap = JSON.parse(sourceMapContent);

    const packageSizes: { [key: string]: PackageInfo } = {};
    const totalSize = sourceMap.sourcesContent
      ? sourceMap.sourcesContent.length
      : 0;

    if (sourceMap.sources && sourceMap.sourcesContent) {
      sourceMap.sources.forEach((source: string, index: number) => {
        if (source && source.includes("node_modules")) {
          const nodeModulesIndex = source.indexOf("node_modules/");
          if (nodeModulesIndex !== -1) {
            const packagePath = source.substring(
              nodeModulesIndex + "node_modules/".length
            );
            const packageName = packagePath.split("/")[0];

            if (!packageSizes[packageName]) {
              packageSizes[packageName] = {
                name: packageName,
                size: 0,
                files: 0,
                percentage: 0,
                path: packagePath,
                category: this.categorizePackage(packageName),
              };
            }

            const contentSize = sourceMap.sourcesContent[index]
              ? sourceMap.sourcesContent[index].length
              : 0;
            packageSizes[packageName].size += contentSize;
            packageSizes[packageName].files += 1;
          }
        }
      });
    }

    // Calculate percentages
    Object.values(packageSizes).forEach((pkg) => {
      pkg.percentage = totalSize > 0 ? (pkg.size / totalSize) * 100 : 0;
    });

    return Object.values(packageSizes).sort((a, b) => b.size - a.size);
  }

  private async analyzeAssets(
    platform: "android" | "ios",
    projectType: "expo" | "cli"
  ): Promise<AssetInfo[]> {
    const assets: AssetInfo[] = [];

    if (projectType === "expo") {
      const assetsPath = path.join(this.projectRoot, "dist", "assets");
      if (await fs.pathExists(assetsPath)) {
        const assetFiles = await fs.readdir(assetsPath);

        for (const asset of assetFiles) {
          const assetPath = path.join(assetsPath, asset);
          const stats = await fs.stat(assetPath);

          assets.push({
            name: asset,
            realName: this.getRealAssetName(asset),
            size: stats.size,
            percentage: 0,
            type: path.extname(asset),
            category: this.categorizeAsset(asset),
          });
        }
      }
    }

    // Calculate percentages
    const totalAssetSize = assets.reduce((sum, asset) => sum + asset.size, 0);
    assets.forEach((asset) => {
      asset.percentage =
        totalAssetSize > 0 ? (asset.size / totalAssetSize) * 100 : 0;
    });

    return assets.sort((a, b) => b.size - a.size);
  }

  private categorizePackage(
    packageName: string
  ): "framework" | "library" | "utility" | "asset" {
    const frameworkPackages = ["react-native", "react", "expo"];
    const utilityPackages = ["lodash", "moment", "date-fns", "ramda"];
    const assetPackages = ["@expo-google-fonts", "@expo/vector-icons"];

    if (frameworkPackages.some((pkg) => packageName.includes(pkg))) {
      return "framework";
    }
    if (utilityPackages.some((pkg) => packageName.includes(pkg))) {
      return "utility";
    }
    if (assetPackages.some((pkg) => packageName.includes(pkg))) {
      return "asset";
    }
    return "library";
  }

  private categorizeAsset(
    assetName: string
  ): "font" | "image" | "icon" | "other" {
    if (
      assetName.endsWith(".ttf") ||
      assetName.endsWith(".otf") ||
      assetName.endsWith(".woff")
    ) {
      return "font";
    }
    if (
      assetName.endsWith(".png") ||
      assetName.endsWith(".jpg") ||
      assetName.endsWith(".jpeg")
    ) {
      return "image";
    }
    if (assetName.includes("icon") || assetName.includes("Icon")) {
      return "icon";
    }
    return "other";
  }

  private getRealAssetName(hashName: string): string {
    // Known asset mappings
    const knownAssets: { [key: string]: string } = {
      b59719d81a60f284b7c372c7891689fd: "NotoSansKR_100Thin.ttf",
      "33e4ba0602de9a23075c13d344127395": "NotoSansKR_200ExtraLight.ttf",
      e61301e66b058697c6031c39edb7c0d2: "NotoSansKR_300Light.ttf",
      e910afbd441c5247227fb4a731d65799: "NotoSansKR_400Regular.ttf",
      "4dee649c78a37741c4f5d9fdb69ea434": "NotoSansKR_500Medium.ttf",
      "90c2026b48704ad2560e68249b15b7f5": "NotoSansKR_600SemiBold.ttf",
      "671db5f821991c90d7f8499bcf9fed7e": "NotoSansKR_700Bold.ttf",
      db13746e4342665b3fb5571c353f8c46: "NotoSansKR_800ExtraBold.ttf",
      "15e2e9d1b8e380eafc51a606a7e671d6": "NotoSansKR_900Black.ttf",
      b62641afc9ab487008e996a5c5865e56: "MaterialCommunityIcons.ttf",
    };

    return knownAssets[hashName] || hashName;
  }
}
