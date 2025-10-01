export interface BundleInfo {
  platform: "android" | "ios";
  bundlePath: string;
  sourceMapPath?: string;
  size: number;
  modules: number;
  projectType: "expo" | "cli";
}

export interface PackageInfo {
  name: string;
  size: number;
  files: number;
  percentage: number;
  path: string;
  category: "framework" | "library" | "utility" | "asset";
}

export interface AssetInfo {
  name: string;
  realName: string;
  size: number;
  percentage: number;
  type: string;
  category: "font" | "image" | "icon" | "other";
}

export interface AnalysisResult {
  bundleInfo: BundleInfo;
  packages: PackageInfo[];
  assets: AssetInfo[];
  totalSize: number;
  generatedAt: string;
  projectPath: string;
}

export interface AnalyzerOptions {
  platform: "android" | "ios";
  projectType?: "expo" | "cli" | "auto";
  outputDir?: string;
  verbose?: boolean;
  open?: boolean;
  format?: "html" | "json" | "console";
}

export interface ProjectDetector {
  isExpo: () => boolean;
  isCLI: () => boolean;
  getProjectType: () => "expo" | "cli";
  getBundlePath: (platform: "android" | "ios") => string;
  getSourceMapPath: (platform: "android" | "ios") => string;
}
