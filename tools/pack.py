"""Empaqueta la extensión como .vsix sin necesitar vsce ni internet.
Uso:  python3 tools/pack.py      (deja el instalador en dist/)"""
import json, os, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pk = json.load(open(os.path.join(ROOT, 'package.json'), encoding='utf8'))
v, name, pub = pk['version'], pk['name'], pk['publisher']
FILES = ['package.json', 'extension.js', 'README.md', 'media/snow.js', 'media/control.json', 'themes/nieve-nocturna-color-theme.json']
CT = '''<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension=".json" ContentType="application/json"/><Default Extension=".js" ContentType="application/javascript"/><Default Extension=".md" ContentType="text/markdown"/><Default Extension=".vsixmanifest" ContentType="text/xml"/></Types>'''
MF = '''<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="%(name)s" Version="%(v)s" Publisher="%(pub)s"/>
    <DisplayName>%(dn)s</DisplayName>
    <Description xml:space="preserve">%(desc)s</Description>
    <Tags>theme,snow,nieve,christmas</Tags>
    <Categories>Themes</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="%(eng)s"/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value=""/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value=""/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui"/>
      <Property Id="Microsoft.VisualStudio.Code.LocalizedLanguages" Value=""/>
    </Properties>
    <License>extension/LICENSE.txt</License>
  </Metadata>
  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
  </Assets>
</PackageManifest>'''
manifest = MF % dict(name=name, v=v, pub=pub, dn=pk['displayName'], desc=pk['description'], eng=pk['engines']['vscode'])
os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
out = os.path.join(ROOT, 'dist', '%s-%s.vsix' % (name, v))
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('[Content_Types].xml', CT)
    z.writestr('extension.vsixmanifest', manifest)
    z.write(os.path.join(ROOT, 'LICENSE'), 'extension/LICENSE.txt')
    for f in FILES:
        z.write(os.path.join(ROOT, f), 'extension/' + f)
print('Instalador listo:', out)
