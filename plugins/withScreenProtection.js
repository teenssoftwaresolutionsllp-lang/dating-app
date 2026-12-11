const { withAppDelegate, withMainActivity } = require('@expo/config-plugins');

const ANDROID_IMPORT = 'import android.view.WindowManager';
const ANDROID_FLAG_SECURE_CALL =
  '    window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)';

function applyAndroidFlagSecure(src) {
  let contents = src;

  if (!contents.includes(ANDROID_IMPORT)) {
    contents = contents.replace(
      'import android.os.Bundle',
      `import android.os.Bundle\n${ANDROID_IMPORT}`,
    );
  }

  if (!contents.includes('FLAG_SECURE')) {
    contents = contents.replace(
      /(\s*super\.onCreate\([^\)]*\))/,
      `\n${ANDROID_FLAG_SECURE_CALL}$1`,
    );
  }

  if (!contents.includes('override fun onResume()')) {
    contents = contents.replace(
      /(\n\s*override fun getMainComponentName)/,
      `\n\n  override fun onResume() {\n    super.onResume()\n${ANDROID_FLAG_SECURE_CALL}\n  }$1`,
    );
  }

  return contents;
}

const IOS_SWIFT_MARKER = '// @crushzo-screen-protection';

function applyIosSwiftPrivacyCover(src) {
  if (src.includes(IOS_SWIFT_MARKER)) {
    return src;
  }

  const swiftSnippet = `
  ${IOS_SWIFT_MARKER}
  private var crushzoPrivacyOverlay: UIView?

  private func crushzoActiveKeyWindow() -> UIWindow? {
    if #available(iOS 15.0, *) {
      return UIApplication.shared.connectedScenes
        .compactMap { $0 as? UIWindowScene }
        .flatMap { $0.windows }
        .first { $0.isKeyWindow }
    }
    return self.window
  }

  private func showCrushzoPrivacyCover() {
    guard crushzoPrivacyOverlay == nil, let targetWindow = crushzoActiveKeyWindow() else {
      return
    }
    let cover = UIView(frame: targetWindow.bounds)
    cover.backgroundColor = .black
    cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    cover.isUserInteractionEnabled = false
    targetWindow.addSubview(cover)
    targetWindow.bringSubviewToFront(cover)
    crushzoPrivacyOverlay = cover
  }

  private func hideCrushzoPrivacyCover() {
    guard !UIScreen.main.isCaptured else {
      return
    }
    crushzoPrivacyOverlay?.removeFromSuperview()
    crushzoPrivacyOverlay = nil
  }

  public override func applicationWillResignActive(_ application: UIApplication) {
    showCrushzoPrivacyCover()
    super.applicationWillResignActive(application)
  }

  public override func applicationDidBecomeActive(_ application: UIApplication) {
    super.applicationDidBecomeActive(application)
    hideCrushzoPrivacyCover()
  }
`;

  // Insert inside the AppDelegate class before its closing brace (before any trailing classes)
  const classMatch = src.match(/class\s+AppDelegate\b[\s\S]*?\{/);
  if (!classMatch) {
    return src;
  }

  const classStartIndex = classMatch.index + classMatch[0].length;
  let depth = 1;
  let insertIndex = -1;
  for (let i = classStartIndex; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        insertIndex = i;
        break;
      }
    }
  }

  if (insertIndex === -1) {
    return src;
  }

  return `${src.slice(0, insertIndex)}${swiftSnippet}\n${src.slice(insertIndex)}`;
}

/**
 * Expo Config Plugin enforcing app-wide screenshot blocking on Android (FLAG_SECURE)
 * and native black app-switcher protection on iOS. Skips locking only when
 * EXPO_PUBLIC_ALLOW_SCREENSHOTS=true (the dedicated internal store-screenshots build).
 */
const withScreenProtection = (config) => {
  if (process.env.EXPO_PUBLIC_ALLOW_SCREENSHOTS === 'true') {
    return config;
  }

  config = withMainActivity(config, (modConfig) => {
    if (modConfig.modResults.language === 'kt') {
      modConfig.modResults.contents = applyAndroidFlagSecure(
        modConfig.modResults.contents,
      );
    }
    return modConfig;
  });

  config = withAppDelegate(config, (modConfig) => {
    if (modConfig.modResults.language === 'swift') {
      modConfig.modResults.contents = applyIosSwiftPrivacyCover(
        modConfig.modResults.contents,
      );
    }
    return modConfig;
  });

  return config;
};

module.exports = withScreenProtection;
