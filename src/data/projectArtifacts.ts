import mainWindowXaml from '../../AlTajerPro/Views/MainWindow.xaml?raw';
import mainWindowCs from '../../AlTajerPro/Views/MainWindow.xaml.cs?raw';
import keygenHtml from '../../Keygen/AlTajerPro_Keygen.html?raw';
import buildWorkflowYml from '../../.github/workflows/build-windows-exe.yml?raw';

export const PROJECT_ARTIFACT_FILES: Record<string, string> = {
  'AlTajerPro/Views/MainWindow.xaml': mainWindowXaml,
  'AlTajerPro/Views/MainWindow.xaml.cs': mainWindowCs,
  'Keygen/AlTajerPro_Keygen.html': keygenHtml,
  '.github/workflows/build-windows-exe.yml': buildWorkflowYml,
};
