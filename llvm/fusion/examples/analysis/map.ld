PHDRS
{
  code PT_LOAD FLAGS(5);
  data PT_LOAD FLAGS(6);
}
SECTIONS
{
  .text 0x10000 : {
    report.o(.text)
    . = ALIGN(16);
    count.o(.text)
  } :code
  .data 0x20000 : { *(.data) } :data
  .bss : { *(.bss) } :data
}
