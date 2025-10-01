import * as fs from "fs-extra";
import * as path from "path";
import { ProjectDetector } from "./types";

export class ProjectDetectorImpl implements ProjectDetector {
  private projectRoot: string;

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot;
  }

  isExpo(): boolean {
    const appJsonPath = path.join(this.projectRoot, "app.json");
    const appConfigPath = path.join(this.projectRoot, "app.config.js");
    const appConfigTsPath = path.join(this.projectRoot, "app.config.ts");
    const expoJsonPath = path.join(this.projectRoot, "expo.json");

    return (
      fs.existsSync(appJsonPath) ||
      fs.existsSync(appConfigPath) ||
      fs.existsSync(appConfigTsPath) ||
      fs.existsSync(expoJsonPath)
    );
  }

  isCLI(): boolean {
    const androidPath = path.join(this.projectRoot, "android");
    const iosPath = path.join(this.projectRoot, "ios");
    const packageJsonPath = path.join(this.projectRoot, "package.json");

    if (!fs.existsSync(packageJsonPath)) {
      return false;
    }

    const packageJson = fs.readJsonSync(packageJsonPath);
    const hasReactNative =
      packageJson.dependencies?.["react-native"] ||
      packageJson.devDependencies?.["react-native"];

    return (
      fs.existsSync(androidPath) && fs.existsSync(iosPath) && hasReactNative
    );
  }

  getProjectType(): "expo" | "cli" {
    if (this.isExpo()) {
      return "expo";
    }
    if (this.isCLI()) {
      return "cli";
    }
    throw new Error(
      "Could not determine project type. Make sure you are in a React Native project."
    );
  }

  getBundlePath(platform: "android" | "ios"): string {
    const projectType = this.getProjectType();

    if (projectType === "expo") {
      // Expo bundle paths
      const distPath = path.join(this.projectRoot, "dist");
      const expoPath = path.join(distPath, "_expo", "static", "js", platform);

      if (fs.existsSync(expoPath)) {
        const files = fs.readdirSync(expoPath);
        const bundleFile = files.find((f) => f.endsWith(".hbc"));
        if (bundleFile) {
          return path.join(expoPath, bundleFile);
        }
      }
      throw new Error(
        `Expo bundle not found for ${platform}. Run 'expo export' first.`
      );
    } else {
      // CLI bundle paths
      const androidPath = path.join(
        this.projectRoot,
        "android",
        "app",
        "build",
        "intermediates",
        "assets",
        "release",
        "index.android.bundle"
      );
      const iosPath = path.join(this.projectRoot, "ios", "main.jsbundle");

      const bundlePath = platform === "android" ? androidPath : iosPath;

      if (fs.existsSync(bundlePath)) {
        return bundlePath;
      }
      throw new Error(
        `CLI bundle not found for ${platform}. Run 'react-native bundle' first.`
      );
    }
  }

  getSourceMapPath(platform: "android" | "ios"): string {
    const projectType = this.getProjectType();

    if (projectType === "expo") {
      // Expo source map paths
      const distPath = path.join(this.projectRoot, "dist");
      const expoPath = path.join(distPath, "_expo", "static", "js", platform);

      if (fs.existsSync(expoPath)) {
        const files = fs.readdirSync(expoPath);
        const sourceMapFile = files.find((f) => f.endsWith(".hbc.map"));
        if (sourceMapFile) {
          return path.join(expoPath, sourceMapFile);
        }
      }
      throw new Error(
        `Expo source map not found for ${platform}. Run 'expo export --dump-sourcemap' first.`
      );
    } else {
      // CLI source map paths
      const androidPath = path.join(
        this.projectRoot,
        "android",
        "app",
        "build",
        "intermediates",
        "assets",
        "release",
        "index.android.bundle.map"
      );
      const iosPath = path.join(this.projectRoot, "ios", "main.jsbundle.map");

      const sourceMapPath = platform === "android" ? androidPath : iosPath;

      if (fs.existsSync(sourceMapPath)) {
        return sourceMapPath;
      }
      throw new Error(
        `CLI source map not found for ${platform}. Run 'react-native bundle --sourcemap-output' first.`
      );
    }
  }
}
