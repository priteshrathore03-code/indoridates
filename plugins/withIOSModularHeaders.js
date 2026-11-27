const { withPodfile } = require("@expo/config-plugins");

module.exports = function withIOSModularHeaders(config) {
  return withPodfile(config, (config) => {
    let podfile = config.modResults.contents;

    if (!podfile.includes("use_modular_headers!")) {
      podfile = "use_modular_headers!\n\n" + podfile;
    }

    config.modResults.contents = podfile;
    return config;
  });
};
