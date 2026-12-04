<?xml version="1.0" encoding="UTF-8" ?>
<!--
     Override of the DSpace 10.1 xoai format (RFC 0033). The official file copies
     the internal XML, which lists the files of every bundle without checking
     permissions. Only the ORIGINAL bundle is published here.
-->
<xsl:stylesheet
	xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
	xmlns:doc="http://www.lyncode.com/xoai"
	version="1.0">
	<xsl:output omit-xml-declaration="yes" method="xml" indent="yes" />

	<xsl:template match="@* | node()">
		<xsl:copy>
			<xsl:apply-templates select="@* | node()" />
		</xsl:copy>
	</xsl:template>

	<xsl:template match="doc:element[@name='bundles']/doc:element[@name='bundle'][not(doc:field[@name='name'] = 'ORIGINAL')]" />
</xsl:stylesheet>
